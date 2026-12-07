# Stage 13 – Profit, invariants and repeatability

**Stage question:** Does a fixed-seed 365-day sorghum year reconcile inputs through a graded sale, receivables, inventory and NAV; does a second season preserve rotation memory; do guard paths fail safely; and does the drought-hedge thesis show in the economics?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass – all loop tools exposed | source-verified |
| Reachable | Pass – inputs, machines, buyers | source-verified |
| Executed | Pass – tick/Night/ledger run | source-verified |
| Effective | Pass – variables change and settle | source-verified |
| Observable & recoverable | Pass – alerts and deadlines | source-verified |
| Settled & durable | Pass – `postLedgerEntry`, invariants, snapshots | source-verified |
| Repeatable & economical | **Technical pass; economic not verified** | SV / not re-probed |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Tick | `tick.ts:87` (`runTick`) | SV | live |
| Ledger post | `ledger.ts:147` (`postLedgerEntry`) | SV | live |
| Observation | `observe.ts:2931` (`buildObservation`) | SV | live |
| Scoring includes assets/liabilities | `scoring.ts:1028` (`scoreFarmRun`) | SV | live |
| Invariants | `state/invariants.ts:117` | SV | live |
| Rotation memory durable | `field-history.ts:23` (bounded 4 rows), `:92`, `:100` | SV | survives year boundary |
| Drought hedge curve | `yield.ts:196-207` | SV | sorghum 0.65 < corn 1.3 |
| Second-season rotation | `agronomy.ts:2031` `refinedRotationQualityFactor` | SV | live |

## Source-verified specifics

- **Central thesis (source-level):** on the same ET deficit sorghum loses ~half the yield corn does (Ky 0.65 vs 1.3), and sorghum keeps accruing GDD up to 38 °C while corn's flowering heat rule starts at 32 °C. The curve-level claim holds. The *economic* claim (sorghum out-earns corn on a hot dry site, corn wins on a good site) depends on price, cost and weather year and was **not measured**.
- Rotation memory is bounded to four seasons but persists across the year boundary via `fieldHistory`.

## Gaps

- **No fixed-seed 365-day run was executed.** Profitability, terminal-state reachability and harness-fault-freedom are unproven. Economic result: not established.
- Guard-path failure safety (late plant, untrafficable, broken combine, wet bin) is source-verified at each gate, not run end to end.
