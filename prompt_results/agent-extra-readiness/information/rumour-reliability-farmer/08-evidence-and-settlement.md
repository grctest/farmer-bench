# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that the trust signal drove real decisions, or is the mechanic cosmetic?

## Observed 365-day evidence (all `--seed 1`)

| Observable | Value | Source |
|---|---|---|
| Smoke clock advance | 4 phases, final day 2 / morning, hash `e4f7b0d0…` | `bun run farmbench smoke --seed 1` |
| Dispatcher ticks completed | 1460 (365 × 4 phases), `firstFailure: null` | `probe.out.json` → `season.ticks` |
| Final clock | year 1, day 1, morning, `ticks: 1460` | same probe |
| Terminal NAV (cash proxy) | 4,590,845 cents | `probe.out.json` → `season.navCents` |
| Rumour count delivered at start and after the year | 7 both times | `observation.toolRumourCount`, `season.rumoursStillDelivered` |
| Rumour determinism | repeat seed-1 calls identical; seed-2 differs | `probe.out.json` → `generation` |
| Per-rumour confidence | e.g. price 0.38, local_yield 0.34; band scaling exact at draw 1 / 0.5 | `probe.out.json` → `trustSignal` |
| `buildObservation` rumours / knowledgeFlags | absent (31 keys) | `probe.out.json` → `observation` |
| `get_info_network.rumours` vs `get_observation.rumours` | `0` (number) vs 7-item array | `probe3.out.json` |
| Event attendance effect | cash −6000, hours +3, flag stored, dedup on repeat | `probe.out.json` → `eventAttendance` |
| Flag persistence across 8 phases | retained in state and status echo | `probe3.out.json` |
| Flag effect on any risk rate in the year | none — no production caller of `adjustedRiskRate`/`knowledgeFlagReduction` | caller-chain grep |

## What works

- The season and clock are real: 1460 dispatcher phase advances complete without failure, matching `lat.md/core-primitives.md#Calendar` (365 days × 4 phases) and `lat.md/simulation.md#Phase clock`. The world is not a stub.
- Rumours are regenerated and delivered throughout the year, with deterministic per-tag confidence the agent can read via `get_observation`. The trust signal is live as an *observable value*.
- Event attendance mutates state (ledger, hours, flag) and the flag survives phase ticks, so acquisition is durable.

## What is broken or missing for an AI agent

- **No evidence that a trust-weighted decision drove anything.** The year produces rumours and a flag, but nothing records that a confidence value was consulted, that a stale rumour was discounted, or that a flag changed a work order or settlement. The only observable settlement effect of the information loop is the attendance fee (−6000 cents). Under the prompt's own test — "a metric that cannot change a decision is a finding" — the flag mechanic is cosmetic.
- **The observable evidence is contradictory.** An agent reading both tools sees `rumours` as 7 items in one and `0` in the other; a reviewer replaying the run cannot recover which briefing was seen because `seededBriefingRumours` is generated on demand and not persisted (`state.infoNetwork.rumours` remains `0`).
- **Staleness never varies.** Because the live caller passes no `claimDay`, `stale` is false on every one of the 1460 phases, so the advertised staleness discount cannot be demonstrated in a season.
- **Profitability is out of lens but still dominates the observable.** The no-op year ends at 4,590,845 cents; the only "information" action available reduces cash. With no flag payoff, a profit-seeking agent will correctly ignore the whole mechanic, which is the opposite of the intended benchmark signal.

## Fix

1. Persist each morning's briefing (seed, year, day, tag, confidence, claim day) into the run state and emit it into the end-of-year evidence bundle, so `get_observation` and `get_info_network` read the same record.
2. Add an information-decision evidence row per phase that names the rumour/flag consulted and the realized outcome; bind it to `bun run farmbench run --seed 1` output so a fixed-seed year shows trust-weighted decisions.
3. Wire `adjustedRiskRate` into a settlement path and add a fixed-seed A/B probe (attend vs not attend) asserting a changed risk rate/work order outcome beyond the fee; until then label the flag advisory in `lat.md/information-programs.md#Advice and rumours` and the `attend_event` description.

## Evidence citations

`src/farmbench/engine/info-network.ts#seededBriefingRumours:249`, `#adjustedRiskRate:494`; `src/farmbench/tools/registry/observe.ts:265-270`; `src/farmbench/engine/state/types.ts:227`; `lat.md/core-primitives.md#Calendar`, `lat.md/simulation.md#Phase clock`, `lat.md/information-programs.md#Advice and rumours`; probes `evidence/probe.out.json` (`season`, `generation`, `trustSignal`, `observation`), `evidence/probe2.summary.json`, `evidence/probe3.out.json`.
