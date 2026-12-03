#![no_std]
//! Volcán: un juego de "push your luck" sobre volcanes de Costa Rica.
//!
//! Cada subida a un volcán tiene una probabilidad de éxito y un premio.
//! Mientras más subes en la misma expedición, más se calienta la montaña
//! (baja la probabilidad). Puedes bajar y guardar tus puntos cuando quieras;
//! si el volcán hace erupción, pierdes los puntos de la expedición.

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, panic_with_error, Address,
    Env, String, Vec,
};

/// Ledgers de ~5 s: 17 280 por día.
const DAY: u32 = 17_280;

/// Expedición en curso (temporary): vive 1 día desde la última subida.
/// Si la dejas abandonada, la lava se enfría y se pierden esos puntos.
const RUN_TTL: u32 = DAY;

/// Estadísticas del jugador (persistent): se extienden a 30 días cada vez
/// que juega, y solo si bajaron de 15 días (no paga renta en cada llamada).
const STATS_TTL: u32 = 30 * DAY;
const STATS_THRESHOLD: u32 = 15 * DAY;

/// Récord global y contador de partidas (instance): igual que stats.
const INSTANCE_TTL: u32 = 30 * DAY;
const INSTANCE_THRESHOLD: u32 = 15 * DAY;

/// Cada subida exitosa en la misma expedición baja la probabilidad en 4 puntos.
const HEAT_PER_CLIMB: u32 = 4;
/// Probabilidad mínima, para que siempre haya esperanza.
const MIN_CHANCE: u32 = 5;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    InvalidVolcano = 1,
    NoActiveRun = 2,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Volcano {
    pub id: u32,
    pub name: String,
    /// Probabilidad base de llegar a la cima (0-100).
    pub chance: u32,
    /// Puntos que suma llegar a la cima.
    pub points: u32,
}

/// Expedición en curso de un jugador.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Run {
    pub points: u32,
    pub climbs: u32,
    pub started_ledger: u32,
    /// Ledger aproximado en que vence si no vuelves a subir.
    pub expires_ledger: u32,
}

/// Historial del jugador.
#[contracttype]
#[derive(Clone, Debug, Default, Eq, PartialEq)]
pub struct Stats {
    /// Puntos guardados en total (solo los de expediciones cobradas).
    pub total: u32,
    /// Mejor expedición cobrada.
    pub best_run: u32,
    pub climbs: u32,
    pub eruptions: u32,
    pub cash_outs: u32,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Record {
    pub player: Address,
    pub points: u32,
    pub ledger: u32,
}

/// Resultado de una subida.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Climb {
    pub volcano: u32,
    /// Tirada del contrato (0-99). Éxito si roll < chance.
    pub roll: u32,
    pub chance: u32,
    pub success: bool,
    pub gained: u32,
    /// Puntos de la expedición después de la subida (0 si hubo erupción).
    pub run_points: u32,
    pub climbs: u32,
}

#[contracttype]
#[derive(Clone)]
enum DataKey {
    Run(Address),
    Stats(Address),
    Record,
    Games,
}

#[contractevent(topics = ["climb"], data_format = "single-value")]
pub struct ClimbEvent {
    #[topic]
    pub player: Address,
    pub result: Climb,
}

#[contractevent(topics = ["cashout"], data_format = "single-value")]
pub struct CashOutEvent {
    #[topic]
    pub player: Address,
    pub points: u32,
}

#[contractevent(topics = ["record"], data_format = "single-value")]
pub struct RecordEvent {
    #[topic]
    pub player: Address,
    pub points: u32,
}

fn volcano(env: &Env, id: u32) -> Option<Volcano> {
    let (name, chance, points) = match id {
        0 => ("Arenal", 85, 1),
        1 => ("Poás", 70, 2),
        2 => ("Irazú", 55, 3),
        3 => ("Rincón de la Vieja", 40, 5),
        4 => ("Turrialba", 25, 10),
        _ => return None,
    };
    Some(Volcano {
        id,
        name: String::from_str(env, name),
        chance,
        points,
    })
}

/// Probabilidad real de una subida: la base menos el calor acumulado.
fn effective_chance(base: u32, climbs: u32) -> u32 {
    base.saturating_sub(climbs * HEAT_PER_CLIMB).max(MIN_CHANCE)
}

fn bump_instance(env: &Env) {
    env.storage()
        .instance()
        .extend_ttl(INSTANCE_THRESHOLD, INSTANCE_TTL);
}

fn load_stats(env: &Env, player: &Address) -> Stats {
    env.storage()
        .persistent()
        .get(&DataKey::Stats(player.clone()))
        .unwrap_or_default()
}

fn save_stats(env: &Env, player: &Address, stats: &Stats) {
    let key = DataKey::Stats(player.clone());
    env.storage().persistent().set(&key, stats);
    env.storage()
        .persistent()
        .extend_ttl(&key, STATS_THRESHOLD, STATS_TTL);
}

#[contract]
pub struct VolcanContract;

#[contractimpl]
impl VolcanContract {
    /// Lista de volcanes con su probabilidad base y premio.
    pub fn volcanoes(env: Env) -> Vec<Volcano> {
        let mut list = Vec::new(&env);
        for id in 0..5 {
            list.push_back(volcano(&env, id).unwrap());
        }
        list
    }

    /// Sube un volcán. Si no hay expedición, empieza una nueva.
    pub fn climb(env: Env, player: Address, volcano_id: u32) -> Climb {
        player.require_auth();
        let v = volcano(&env, volcano_id)
            .unwrap_or_else(|| panic_with_error!(&env, Error::InvalidVolcano));

        let run_key = DataKey::Run(player.clone());
        let mut run: Run = env.storage().temporary().get(&run_key).unwrap_or(Run {
            points: 0,
            climbs: 0,
            started_ledger: env.ledger().sequence(),
            expires_ledger: 0,
        });

        let chance = effective_chance(v.chance, run.climbs);
        let roll = env.prng().gen_range::<u64>(0..100) as u32;
        let success = roll < chance;

        let mut stats = load_stats(&env, &player);
        stats.climbs += 1;

        let result = if success {
            run.points += v.points;
            run.climbs += 1;
            run.expires_ledger = env.ledger().sequence() + RUN_TTL;
            env.storage().temporary().set(&run_key, &run);
            env.storage().temporary().extend_ttl(&run_key, RUN_TTL, RUN_TTL);
            Climb {
                volcano: volcano_id,
                roll,
                chance,
                success,
                gained: v.points,
                run_points: run.points,
                climbs: run.climbs,
            }
        } else {
            // Erupción: se pierde la expedición. La borramos en vez de
            // esperar a que expire, así no ocupa espacio.
            env.storage().temporary().remove(&run_key);
            stats.eruptions += 1;
            Climb {
                volcano: volcano_id,
                roll,
                chance,
                success,
                gained: 0,
                run_points: 0,
                climbs: run.climbs,
            }
        };

        save_stats(&env, &player, &stats);
        let games: u32 = env.storage().instance().get(&DataKey::Games).unwrap_or(0);
        env.storage().instance().set(&DataKey::Games, &(games + 1));
        bump_instance(&env);

        ClimbEvent {
            player,
            result: result.clone(),
        }
        .publish(&env);
        result
    }

    /// Baja del volcán y guarda los puntos de la expedición.
    pub fn cash_out(env: Env, player: Address) -> Stats {
        player.require_auth();
        let run_key = DataKey::Run(player.clone());
        let run: Run = env
            .storage()
            .temporary()
            .get(&run_key)
            .unwrap_or_else(|| panic_with_error!(&env, Error::NoActiveRun));
        env.storage().temporary().remove(&run_key);

        let mut stats = load_stats(&env, &player);
        stats.total += run.points;
        stats.cash_outs += 1;
        if run.points > stats.best_run {
            stats.best_run = run.points;
        }
        save_stats(&env, &player, &stats);

        let beats_record = match env
            .storage()
            .instance()
            .get::<_, Record>(&DataKey::Record)
        {
            Some(r) => run.points > r.points,
            None => true,
        };
        if beats_record {
            env.storage().instance().set(
                &DataKey::Record,
                &Record {
                    player: player.clone(),
                    points: run.points,
                    ledger: env.ledger().sequence(),
                },
            );
            RecordEvent {
                player: player.clone(),
                points: run.points,
            }
            .publish(&env);
        }
        bump_instance(&env);

        CashOutEvent {
            player,
            points: run.points,
        }
        .publish(&env);
        stats
    }

    /// Expedición en curso (None si no hay o si ya expiró).
    pub fn get_run(env: Env, player: Address) -> Option<Run> {
        env.storage().temporary().get(&DataKey::Run(player))
    }

    /// Probabilidad real de la próxima subida a un volcán para este jugador.
    pub fn next_chance(env: Env, player: Address, volcano_id: u32) -> u32 {
        let v = volcano(&env, volcano_id)
            .unwrap_or_else(|| panic_with_error!(&env, Error::InvalidVolcano));
        let climbs = env
            .storage()
            .temporary()
            .get::<_, Run>(&DataKey::Run(player))
            .map(|r| r.climbs)
            .unwrap_or(0);
        effective_chance(v.chance, climbs)
    }

    pub fn get_stats(env: Env, player: Address) -> Stats {
        load_stats(&env, &player)
    }

    pub fn get_record(env: Env) -> Option<Record> {
        env.storage().instance().get(&DataKey::Record)
    }

    /// Total de subidas jugadas en el contrato.
    pub fn games(env: Env) -> u32 {
        env.storage().instance().get(&DataKey::Games).unwrap_or(0)
    }

    /// Cualquiera puede pagar para extender el TTL de sus estadísticas
    /// sin jugar (por ejemplo antes de irse de vacaciones).
    pub fn keep_alive(env: Env, player: Address) {
        let key = DataKey::Stats(player);
        if env.storage().persistent().has(&key) {
            env.storage()
                .persistent()
                .extend_ttl(&key, STATS_THRESHOLD, STATS_TTL);
        }
        bump_instance(&env);
    }
}

mod test;
