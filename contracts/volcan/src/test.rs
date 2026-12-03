#![cfg(test)]

use super::*;
use soroban_sdk::testutils::{storage::Persistent, storage::Temporary, Address as _, Ledger};

fn setup() -> (Env, VolcanContractClient<'static>, Address) {
    let env = Env::default();
    env.mock_all_auths();
    let id = env.register(VolcanContract, ());
    let client = VolcanContractClient::new(&env, &id);
    let player = Address::generate(&env);
    (env, client, player)
}

/// Sube hasta lograr una cima (o hasta 50 intentos).
fn climb_until_success(client: &VolcanContractClient, player: &Address, volcano: u32) -> Climb {
    for _ in 0..50 {
        let c = client.climb(player, &volcano);
        if c.success {
            return c;
        }
    }
    panic!("nunca llegó a la cima");
}

#[test]
fn lists_five_volcanoes() {
    let (_env, client, _) = setup();
    let list = client.volcanoes();
    assert_eq!(list.len(), 5);
    assert_eq!(list.get(0).unwrap().chance, 85);
    assert_eq!(list.get(4).unwrap().points, 10);
}

#[test]
fn invalid_volcano_fails() {
    let (_env, client, player) = setup();
    assert_eq!(
        client.try_climb(&player, &9),
        Err(Ok(soroban_sdk::Error::from_contract_error(Error::InvalidVolcano as u32)))
    );
}

#[test]
fn roll_decides_the_result() {
    let (_env, client, player) = setup();
    for _ in 0..40 {
        let c = client.climb(&player, &2);
        assert!(c.roll < 100);
        assert_eq!(c.success, c.roll < c.chance);
        if c.success {
            assert_eq!(c.gained, 3);
        } else {
            assert_eq!(c.run_points, 0);
            assert!(client.get_run(&player).is_none());
        }
    }
    let stats = client.get_stats(&player);
    assert_eq!(stats.climbs, 40);
    assert_eq!(client.games(), 40);
}

#[test]
fn heat_lowers_the_chance() {
    let (_env, client, player) = setup();
    assert_eq!(client.next_chance(&player, &0), 85);
    let c = climb_until_success(&client, &player, 0);
    let expected = 85 - c.climbs * HEAT_PER_CLIMB;
    assert_eq!(client.next_chance(&player, &0), expected);
    assert_eq!(effective_chance(25, 10), MIN_CHANCE);
}

#[test]
fn cash_out_banks_points_and_sets_record() {
    let (env, client, player) = setup();
    let c = climb_until_success(&client, &player, 0);
    let stats = client.cash_out(&player);
    assert_eq!(stats.total, c.run_points);
    assert_eq!(stats.best_run, c.run_points);
    assert_eq!(stats.cash_outs, 1);
    assert!(client.get_run(&player).is_none());

    let record = client.get_record().unwrap();
    assert_eq!(record.player, player);
    assert_eq!(record.points, c.run_points);

    // Otro jugador sin expedición no puede cobrar.
    let other = Address::generate(&env);
    assert_eq!(client.try_cash_out(&other), Err(Ok(soroban_sdk::Error::from_contract_error(Error::NoActiveRun as u32))));
}

#[test]
fn cash_out_without_run_fails() {
    let (_env, client, player) = setup();
    assert_eq!(client.try_cash_out(&player), Err(Ok(soroban_sdk::Error::from_contract_error(Error::NoActiveRun as u32))));
}

#[test]
fn run_uses_temporary_storage_with_one_day_ttl() {
    let (env, client, player) = setup();
    climb_until_success(&client, &player, 0);
    let key = DataKey::Run(player.clone());
    env.as_contract(&client.address, || {
        assert!(env.storage().temporary().has(&key));
        assert_eq!(env.storage().temporary().get_ttl(&key), RUN_TTL);
    });
    let run = client.get_run(&player).unwrap();
    assert_eq!(run.expires_ledger, env.ledger().sequence() + RUN_TTL);
}

#[test]
fn abandoned_run_expires() {
    let (env, client, player) = setup();
    climb_until_success(&client, &player, 0);
    assert!(client.get_run(&player).is_some());

    // Pasa más de un día sin subir: la expedición desaparece.
    env.ledger().with_mut(|l| l.sequence_number += RUN_TTL + 1);
    assert!(client.get_run(&player).is_none());
    assert_eq!(client.try_cash_out(&player), Err(Ok(soroban_sdk::Error::from_contract_error(Error::NoActiveRun as u32))));
}

#[test]
fn stats_use_persistent_storage_extended_30_days() {
    let (env, client, player) = setup();
    client.climb(&player, &0);
    let key = DataKey::Stats(player.clone());
    env.as_contract(&client.address, || {
        assert_eq!(env.storage().persistent().get_ttl(&key), STATS_TTL);
    });

    // A los 20 días quedan 10 (< 15): keep_alive lo devuelve a 30.
    env.ledger().with_mut(|l| l.sequence_number += 20 * DAY);
    client.keep_alive(&player);
    env.as_contract(&client.address, || {
        assert_eq!(env.storage().persistent().get_ttl(&key), STATS_TTL);
    });
    assert_eq!(client.get_stats(&player).climbs, 1);
}
