# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Not verifiable.** The source provides the arithmetic and durability plumbing (tick invariants, ledger, scoring, year-boundary clocks), but no fixed-seed 365-day dispatcher run was executed. Technical support and economic viability are reported separately; neither the scripted reference nor one seed can establish storage profitability.

Persona: seed `gb-audit-2026` (analysis lens — **not** executed), standard ruleset, opening state, 365-day horizon plus a reasoned second-year boundary. No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Prep cost/hours, bait cost, isolation cost, auction fees | `storage-logistics.ts:346-348, 366`; `drying.ts#CO_STORAGE_ISOLATION_COST_CENTS:1491`; `machinery.ts#auctionSettlement:2106-2125` | source-verified |
| Shrink, heating, mixing, grade haircut all change quantity/value/grade | `market-system.ts:602-769` | source-verified |
| Ledger posts storage/heating losses once per Night | `market-system.ts:756-769` (`postMarketRealizedLoss`) | source-verified |
| `runTick` runs summary + full invariants post-tick | `tick.ts:105-119` | source-verified |
| Dispatcher runs full invariants post-invoke | `dispatcher.ts:1620` | source-verified |
| `scoreFarmRun` counts structures, inventory, receivables, infrastructure | `scoring.ts:771-811, 842-858` | source-verified |
| Year-boundary prep/grade/failure clocks persist | `storage-logistics.ts#binPrepStampMatchesYear:641-667`; `market-system.ts:245-252`; `infrastructure-service.ts#infrastructureOverdueDays:87-99` | source-verified |
| Snapshot/run-store re-assert invariants on load | `snapshot-storage.ts:354`; `run-store.ts:1054` | source-verified |
| Due days 160/210 fall within the 365-day horizon | `infrastructure-service.ts:49-50`; `tick.ts:26` | source-verified + source-derived arithmetic |

## Complete trace

- **Exposed.** `runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` are exported on the public engine surface (`public/engine.ts:113, 152-155, 226, 712, 784, 808` etc.) — source-verified.
- **Reachable.** All are callable by the harness/dispatcher; no hidden certification gate (source-verified). No probe performed.
- **Executed.** Statically, `runTick` advances the clock and runs the 15 non-clock systems in canonical order (`tick.ts:98-104`), then invariants (`:109-118`). Night `createMarketSystem` performs the storage settlement described in stages 3/5/8 (source-verified). Dispatcher post-invoke invariants at `dispatcher.ts:1620` (source-verified).
- **Effective.** Cash, receivables, inventory and NAV are settled from persisted state; grade aging uses ordinal idempotency (`lastMarketGradeAgeOrdinal`) and prep/failure clocks use absolute year/day arithmetic (source-verified).
- **Observable and recoverable.** `buildObservation` publishes storage/infrastructure/valuation slices (`observe.ts:4386, 4622`; `observe-views-slices.ts:127-253`) (source-verified).
- **Settled and durable.** Invariants run on post-invoke and post-tick state and on snapshot load (source-verified). Bushel conservation checked by occupancy/capacity invariants (`invariants.ts:881-899`).
- **Repeatable and economical — technical support:** Year 2 re-prep is reachable (stamp is year-scoped); grade aging and failure overdue clocks use persisted years; a second bin cannot be duplicated. **Economically:** **Not verifiable** — no seeded 365-day run executed; net storage result (prep/bait/fill/draw labour − shrink/mixing/heating − inspection/repair + grade/resale) was not observed end to end.

## Guard-path arithmetic (source-derived, not probed)

- Prep at day 1 is fresh through day 181 (`BIN_PREP_FRESH_DAYS = 180`, `elapsed <= 180`); at day 182 it reads 1.0 (`storage-logistics.ts:660-703`).
- Silo due day 210 and grain-bin due day 160 both lie inside a 365-day year, so the due notices are reachable in year 1 (`infrastructure-service.ts:49-50`).
- Opening bin gross at sale = 800,000c at condition 70; net = gross − 3% commission − flat transport (`structures.ts:249-254`; `machinery.ts:2118-2124`).

## Caveats carried forward

- **GB-OPEN-BIN-FAIL-LINK**, **GB-SILO-SEAM**, **GB-INVARIANT-FAILED-BIN**, **GB-PREP-REFRESH**, **GB-FILL-DRAW-LABOUR**, **GB-AUCTION-NOISE** remain open (see [findings-and-fixes.md](findings-and-fixes.md)).
- Runtime behavior was **not re-probed**: no dispatcher path is claimed to succeed, and no seed is claimed profitable.

Back to the [index](README.md).
