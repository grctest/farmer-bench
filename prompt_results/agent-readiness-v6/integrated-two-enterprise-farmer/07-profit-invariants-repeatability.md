# 07 — Profit, invariants, and repeatability

Audit date: 2026-12-28 · Seed: `1` · Ruleset: `realism_v1` · Horizon: 365-day attempt.

## Combined NAV

`scoreFarmRun(openingState, terminalState, outcome, pricers)` computes opening and terminal NAV under both the holding and forced-liquidation bases and reports `profitCents = terminal.total - opening.total`. `computeNav` folds the same state buckets for both enterprises: cash, inventory (including `honey_extracted`, hay/silage and seed lots), machinery, structures, **livestock** (`herd.valueCents` + feed reserve), **apiary** (`colony.valueCents`), crops (growing/perennial), land, receivables, prepaid expenses, margin, ecosystem credits, and liabilities/obligations. The quality overlay also prices `honeyGradeCents` and `herdConditionCents` from persisted state. This is one combined NAV: apiary and crop value are not separate scoring paths.

## Invariants

- `assertStateInvariants` runs on every successful tool mutation in the dispatcher and at the end of each tick by default; `assertSummaryInvariants` runs on every tick regardless. The full hub is the domain invariant set; the cheap tier checks schema version, ledger cash equality, safe-integer money and counters.
- Probe: every successful establishment, placement, ordering and work-order mutation passed the dispatcher guard and returned a valid envelope; no invariant violation was observed.
- `runTick` also asserts the canonical system order and exact system set (if expected) before running systems; this protects mixed-domain runs from silent ordering drift.
- `stateInvariantVerdicts` gives per-domain isolation for diagnostics.

## Repeatability

- The full 365-day cycle was **not** runtime-run. The fixed-seed task budget forbids a full check chain; the day loop proved expensive (roughly 12 s per simulated day in this container), so the audit used a minimal fixed-seed seam probe and source re-derivation for later stages.
- The source supports a second cycle: the apiary colony persists across the year (`apiary` state, winter feed, treatment withdrawal, spring survivors), the crop year rolls over through `advancePhase`, and the work-order due-date helpers use `absoluteDueDay` across the year boundary.
- The economical question is not established: the probe observed 25,000 c apiary establishment and 151,470 c canola seed cost; no crop/honey revenue settled within the probe.

## Evidence matrix — profit / invariants / repeatability

| Requirement | Finding | Evidence class | Exact source |
|---|---|---|---|
| One combined NAV | `computeNav` includes `live stock` and `apiary` buckets alongside inventory, crops and cash; `scoreFarmRun` returns opening/terminal holding and forced bases and profit | source-verified | `src/farmbench/engine/scoring.ts#computeNav`; `#scoreFarmRun` |
| Quality/value settlement | `honeyGradeCents` and `herdConditionCents` are included in the quality overlay; apiary colony `valueCents` is in NAV | source-verified | `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`; `#computeNav` |
| Invariants after seams | Dispatcher calls `assertStateInvariants` after non-read mutations; `runTick` runs summary invariants and full invariants on the default cadence | runtime-probed + source-verified | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Canonical tick order | `CANONICAL_SYSTEM_ORDER` and `createStandardSystems` keep scheduler/agronomy/livestock/apiary/finance/scoring/observation in one order | source-verified | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`; `src/farmbench/engine/systems.ts#createStandardSystems` |
| Durability across ticks | Active-domain derivation (`activeDomains`) and the persisted seams (`apiary`, `apiarySeams`, `extendedSystems.forage`, `workOrders`) survive tick boundaries; `forageFor` reads the seam back | source-verified | `src/farmbench/engine/active-domains.ts#activeDomains`; `src/farmbench/engine/forage.ts#forageFor` |
| Repeatability | Source supports the second cycle; runtime 365-day repeatability is **not verified** | source-verified; runtime not probed | `src/farmbench/engine/forage.ts`; `src/farmbench/engine/bees.ts`; `src/farmbench/engine/scoring.ts` |
| Economic result | Not established. Probe cash moved by establishment and seed costs; no sale settled | runtime-probed (costs only) | `probes/probe-19-beecrop-loop.seed1.log` |

## Gate verdict

- Invariants: **yes** (source and probe).
- Combined NAV: **source-verified**.
- Durability: **source-verified**; probe stayed within a day boundary.
- Repeatability: **not verified** at runtime.
- Economic viability: **not established** for seed 1 or the persona.
