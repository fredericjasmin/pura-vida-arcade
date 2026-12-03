import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Footer } from "./components/Footer";
import { Hero } from "./components/Hero";
import { Navbar } from "./components/Navbar";
import { ErrorBanner, FriendbotBanner } from "./components/Notices";
import { ResultBanner, type ResultView } from "./components/ResultBanner";
import { Rules } from "./components/Rules";
import { RunPanel } from "./components/RunPanel";
import { StatsPanel } from "./components/StatsPanel";
import { VolcanoCard, type CardStatus } from "./components/VolcanoCard";
import {
  accountExists,
  cashOut,
  climbVolcano,
  friendbotLink,
  fundWithFriendbot,
  keepAlive,
  loadChances,
  loadGames,
  loadLatestLedger,
  loadRecord,
  loadRun,
  loadStats,
  loadVolcanoes,
  type ContractRecord,
  type LedgerInfo,
  type Phase,
  type Run,
  type Stats,
  type Volcano,
} from "./lib/contract";
import { estimateExpiry, formatClock, formatDay } from "./lib/format";
import { describeError, type FriendlyError } from "./lib/errors";
import {
  connectWallet,
  disconnectWallet,
  initWallet,
  storedAddress,
} from "./lib/wallet";

type ActionKind = "climb" | "cashOut" | "keepAlive";

interface ActiveAction {
  kind: ActionKind;
  volcanoId?: number;
  phase: Phase;
}

export default function App() {
  const [address, setAddress] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [accountMissing, setAccountMissing] = useState(false);
  const [funding, setFunding] = useState(false);

  const [volcanoes, setVolcanoes] = useState<Volcano[] | null>(null);
  const [record, setRecord] = useState<ContractRecord | undefined>(undefined);
  const [games, setGames] = useState<number | undefined>(undefined);
  const [ledger, setLedger] = useState<LedgerInfo | null>(null);

  const [run, setRun] = useState<Run | undefined>(undefined);
  const [stats, setStats] = useState<Stats | undefined>(undefined);
  const [chances, setChances] = useState<Record<number, number>>({});

  const [action, setAction] = useState<ActiveAction | null>(null);
  const [result, setResult] = useState<ResultView | null>(null);
  const [resultHash, setResultHash] = useState<string | undefined>(undefined);
  const [error, setError] = useState<FriendlyError | null>(null);
  const [keepAliveNote, setKeepAliveNote] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const actionRef = useRef<ActiveAction | null>(null);
  actionRef.current = action;
  const resultRef = useRef<HTMLDivElement | null>(null);

  // ------------------------------------------------------------- lecturas

  const refreshGlobal = useCallback(async () => {
    const [volcanoList, globalRecord, totalGames, ledgerInfo] = await Promise.all(
      [loadVolcanoes(), loadRecord(), loadGames(), loadLatestLedger()],
    );
    setVolcanoes(volcanoList);
    setRecord(globalRecord);
    setGames(totalGames);
    setLedger(ledgerInfo);
  }, []);

  const refreshPlayer = useCallback(
    async (playerAddress: string) => {
      const [playerRun, playerStats, volcanoList] = await Promise.all([
        loadRun(playerAddress),
        loadStats(playerAddress),
        volcanoes ? Promise.resolve(volcanoes) : loadVolcanoes(),
      ]);
      const nextChances = await loadChances(playerAddress, volcanoList);
      setRun(playerRun);
      setStats(playerStats);
      setChances(nextChances);
    },
    [volcanoes],
  );

  const refreshSafely = useCallback(
    async (playerAddress: string | null) => {
      try {
        await refreshGlobal();
        if (playerAddress && !actionRef.current) {
          await refreshPlayer(playerAddress);
        }
      } catch (err) {
        setError(describeError(err));
      }
    },
    [refreshGlobal, refreshPlayer],
  );

  // ------------------------------------------------------------- efectos

  useEffect(() => {
    initWallet();
    void (async () => {
      const stored = await storedAddress();
      if (stored) setAddress(stored);
      try {
        await refreshGlobal();
      } catch (err) {
        setError(describeError(err));
      }
    })();
  }, [refreshGlobal]);

  useEffect(() => {
    if (!address) return;
    void (async () => {
      try {
        const exists = await accountExists(address);
        setAccountMissing(!exists);
        if (exists) {
          await refreshPlayer(address);
        }
      } catch (err) {
        setError(describeError(err));
      }
    })();
  }, [address, refreshPlayer]);

  // Reloj que avanza el vencimiento estimado de la expedición.
  useEffect(() => {
    if (!run) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 10_000);
    return () => window.clearInterval(id);
  }, [run]);

  // Sondeo suave: ledger, récord y datos del jugador.
  useEffect(() => {
    const id = window.setInterval(() => {
      void refreshSafely(address);
    }, 30_000);
    return () => window.clearInterval(id);
  }, [address, refreshSafely]);

  // La vista salta al resultado recién llegado.
  useEffect(() => {
    if (!result) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    resultRef.current?.scrollIntoView({
      behavior: reduce ? "auto" : "smooth",
      block: "nearest",
    });
  }, [result]);

  // ------------------------------------------------------------- acciones

  const phaseListener = useCallback((phase: Phase) => {
    setAction((prev) => (prev ? { ...prev, phase } : prev));
  }, []);

  async function handleConnect() {
    setError(null);
    setConnecting(true);
    try {
      const connected = await connectWallet();
      if (connected) setAddress(connected);
    } catch (err) {
      setError(describeError(err));
    } finally {
      setConnecting(false);
    }
  }

  async function handleDisconnect() {
    try {
      await disconnectWallet();
    } catch {
      // La wallet ya estaba suelta; seguimos adelante.
    }
    setAddress(null);
    setRun(undefined);
    setStats(undefined);
    setChances({});
    setAccountMissing(false);
    setResult(null);
    setResultHash(undefined);
    setKeepAliveNote(null);
  }

  async function handleClimb(volcanoId: number) {
    if (actionRef.current) return;
    if (!address) {
      await handleConnect();
      return;
    }
    if (accountMissing) return;
    const volcano = volcanoes?.find((item) => item.id === volcanoId);
    if (!volcano) return;
    const previousPoints = run?.points ?? 0;

    setError(null);
    setResult(null);
    setResultHash(undefined);
    setKeepAliveNote(null);
    setAction({ kind: "climb", volcanoId, phase: "preparando" });
    try {
      const outcome = await climbVolcano(address, volcanoId, phaseListener);
      setResult({
        kind: "climb",
        volcanoName: volcano.name,
        climb: outcome.climb,
        previousPoints,
      });
      setResultHash(outcome.hash);
      await refreshGlobal();
      await refreshPlayer(address);
    } catch (err) {
      setError(describeError(err));
    } finally {
      setAction(null);
    }
  }

  async function handleCashOut() {
    if (!address || !run || actionRef.current) return;
    const points = run.points;

    setError(null);
    setResult(null);
    setResultHash(undefined);
    setAction({ kind: "cashOut", phase: "preparando" });
    try {
      const outcome = await cashOut(address, phaseListener);
      setResult({ kind: "cashOut", points, stats: outcome.stats });
      setResultHash(outcome.hash);
      await refreshGlobal();
      await refreshPlayer(address);
    } catch (err) {
      setError(describeError(err));
    } finally {
      setAction(null);
    }
  }

  async function handleKeepAlive() {
    if (!address || actionRef.current) return;

    setError(null);
    setAction({ kind: "keepAlive", phase: "preparando" });
    try {
      const outcome = await keepAlive(address, phaseListener);
      setKeepAliveNote("Listo: tus estadísticas quedan vivas 30 días más.");
      setResult({ kind: "keepAlive" });
      setResultHash(outcome.hash);
      await refreshPlayer(address);
    } catch (err) {
      setError(describeError(err));
    } finally {
      setAction(null);
    }
  }

  async function handleFund() {
    if (!address) return;
    setFunding(true);
    try {
      await fundWithFriendbot(address);
      setAccountMissing(false);
      await refreshPlayer(address);
    } catch (err) {
      setError({
        title:
          "Friendbot no respondió desde el navegador. Abre el enlace directo, fondea tu cuenta y vuelve a intentar.",
        detail: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setFunding(false);
    }
  }

  // ------------------------------------------------------------- derivados

  const expiry = useMemo(() => {
    if (!run || !ledger) return null;
    const { remainingSeconds } = estimateExpiry(
      run.expires_ledger,
      ledger.sequence,
      ledger.fetchedAt,
      nowMs,
    );
    const target = new Date(nowMs + Math.max(0, remainingSeconds) * 1000);
    return {
      remainingSeconds,
      clock: formatClock(target),
      day: formatDay(target),
    };
  }, [run, ledger, nowMs]);

  const cardStatus = (volcanoId: number): CardStatus => {
    if (action?.kind === "climb" && action.volcanoId === volcanoId) {
      return "climbing";
    }
    if (action) return "busy";
    if (accountMissing) return "disabled";
    return "idle";
  };

  const sortedVolcanoes = useMemo(() => {
    if (!volcanoes) return null;
    return [...volcanoes].sort((a, b) => a.id - b.id);
  }, [volcanoes]);

  return (
    <>
      <Navbar
        address={address}
        connecting={connecting}
        onConnect={handleConnect}
        onDisconnect={handleDisconnect}
      />
      <Hero />
      <main className="container page">
        <div className="notice-stack">
          {error ? (
            <ErrorBanner error={error} onDismiss={() => setError(null)} />
          ) : null}
          {address && accountMissing ? (
            <FriendbotBanner
              address={address}
              funding={funding}
              onFund={handleFund}
              directLink={friendbotLink(address)}
            />
          ) : null}
        </div>

        <div ref={resultRef} className="result-slot">
          {result ? <ResultBanner result={result} txHash={resultHash} /> : null}
        </div>

        <section className="play" aria-label="Zona de juego">
          <section className="volcano-zone" aria-labelledby="volcanoes-title">
            <h2 id="volcanoes-title" className="section-title">
              Los volcanes
            </h2>
            <p className="volcanoes-hint">
              {address
                ? "Toca un volcán para subir. Tu wallet te pedirá firmar la transacción."
                : "Conecta tu wallet para jugar: tocar un volcán abre el selector de wallets."}
            </p>
            {sortedVolcanoes ? (
              <div className="volcano-grid">
                {sortedVolcanoes.map((volcano) => (
                  <VolcanoCard
                    key={volcano.id}
                    volcano={volcano}
                    chance={chances[volcano.id] ?? volcano.chance}
                    baseChance={volcano.chance}
                    status={cardStatus(volcano.id)}
                    phase={action?.phase ?? "preparando"}
                    connectHint={!address}
                    onClimb={handleClimb}
                  />
                ))}
              </div>
            ) : (
              <p className="loading-row">
                <span className="spinner" aria-hidden="true" />
                Cargando los volcanes del contrato…
              </p>
            )}
          </section>

          <RunPanel
            address={address}
            run={run}
            remainingSeconds={expiry?.remainingSeconds ?? null}
            expiryClock={expiry?.clock ?? null}
            expiryDay={expiry?.day ?? null}
            actionKind={action?.kind ?? null}
            phase={action?.phase ?? "preparando"}
            disabled={accountMissing}
            onCashOut={handleCashOut}
            onConnect={handleConnect}
          />
        </section>

        <StatsPanel
          address={address}
          stats={stats}
          record={record}
          games={games}
          actionKind={action?.kind ?? null}
          phase={action?.phase ?? "preparando"}
          keepAliveNote={keepAliveNote}
          onKeepAlive={handleKeepAlive}
        />

        <Rules />
      </main>
      <Footer />
    </>
  );
}
