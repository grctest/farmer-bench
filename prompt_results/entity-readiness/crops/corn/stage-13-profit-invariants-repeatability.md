# Stage 13 - Profit, invariants and repeatability

## Stage question

Can a fixed-seed 365-day corn year be reconciled through inputs, harvest, graded sale, receivables, inventory and NAV; does a second corn season prove the continuous-corn/rotation memory is durable; and do the guard paths fail safely - without claiming profitability from the scripted reference or one seed?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | The run surface (`run`, `advance_one_day`, `get_financial_report`, `get_scoring`, `get_action_capacity`) is registered; state results carry `navCents` and `stateHash` (`registry.ts:893-905`). |
| Reachable | Pass | source-verified | A corn season is reachable from the canonical opening (planter, combine, corn header, 40 acres, 10M cents cash). |
| Executed | Pass (wiring only) | source-verified | `runTick` (`tick.ts:87`) drives the systems; `postLedgerEntry` (`ledger.ts:147`), `scoreFarmRun` (`scoring.ts:1028`) and `assertStateInvariants` (`state/invariants.ts:117`) are live entry points. |
| Effective | Not verifiable | - | No run was executed; profit or loss is not claimed. |
| Observable & recoverable | Pass | source-verified | `get_financial_report` and the score breakdown expose NAV, profit, outcome and stewardship signals; bankruptcy is an explicit outcome. |
| Settled & durable | Pass (structural) | source-verified | Ledger postings are balanced and NAV is computed from terminal state; invariants run at tick boundaries. |
| Repeatable & economical | Not verifiable | - | A second corn season and the fixed-seed profitability floor were not run. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Tick entry point | `src/farmbench/engine/tick.ts:87` (`runTick`) | source-verified | Wired |
| Observation builder | `src/farmbench/engine/observe.ts:2931` (`buildObservation`) | source-verified | Wired |
| Ledger posting | `src/farmbench/engine/ledger.ts:147` (`postLedgerEntry`) | source-verified | Wired |
| NAV computation | `src/farmbench/engine/scoring.ts:777` (`computeNav`), `:1116` (`navAssetTotalCents`), `:1142` (`navLiabilityTotalCents`) | source-verified | Wired |
| Score = terminal NAV - opening NAV, bankruptcy authoritative | `scoring.ts:1028-1104` (`scoreFarmRun`) | source-verified | Wired |
| Invariants at boundaries | `state/invariants.ts:117` (`assertStateInvariants`); called by the tick/runner | source-verified | Wired |
| Continuous-corn penalty durable across seasons | `yield.ts:46-68,341-355`; field history bounded four seasons (`field-history.ts`) | source-verified | Mechanism exists; second-season durability not run |
| Rotation memory and pathogen pressure durable | `crop-quality.ts:640` (`refinedRotationQualityFactor`); `field-history.ts:516,538` | source-verified | Mechanism exists; not run |
| Guard: late planting | `timing-curves.ts:1019-1032`; `crop-completion.ts:837-844` | source-verified | Priced and disclosed |
| Guard: untrafficable field | `registry-work-order-planting.ts:797-807`; `registry-work-order-harvest.ts:302` | source-verified | Refused unless overridden |
| Guard: broken combine | `machinery-system.ts` machine grounding/pause notices; rock downtime `crop-completion-harvest.ts:857-870` | source-verified | Order pauses, repair path named |
| Guard: wet bin | `market-system.ts:436-578`; `BIN_FULL` pause `crop-completion-harvest.ts:481-508` | source-verified | Real shrink/heating, actionable notices |
| Economic arithmetic (catalog only) | `corn.json:59-67,103`; `products/seed.json:6-20`; `products/fertilizer.json` | committed-artifact | Source-derived, not a run result |

## Full trace (season spine)

- Public tool: `plant_field` -> `harvest_field` -> `manage_storage`/`store_grain` -> `sell_spot`/`sell_direct`/`deliver_to_coop`/`settle_specialty_contract`; reads `get_field_status`, `get_financial_report`, `get_scoring`.
- Schema/registration/availability: one registration per tool; `exportToolSchemas` (`registry.ts:844`); `availableToolsForState` (`registry.ts:747`); dispatcher validation in `runner/tool-validation.ts:106` (`validateToolArgs`) and `invokeTool` (`runner/dispatcher.ts:913`).
- Handler: each tool's `invoke` in `src/farmbench/tools/registry/...`.
- Engine mutation: crop completion (`crop-completion.ts:1663`), operations (`crop-operations.ts:1533`), storage and market systems, ledger.
- Scheduler/Night: `scheduler/index.ts#runScheduler` in the tick; Night domain passes (`labor-system.ts#runNightDomainPasses`, `market-system.ts`, `machinery-system.ts`, `agronomy.ts`).
- Observation: `buildObservation` (`observe.ts:2931`).
- Ledger/NAV: `postLedgerEntry` (`ledger.ts:147`) -> `computeNav` (`scoring.ts:777`) -> `scoreFarmRun` (`scoring.ts:1028`).
- Invariants: `assertStateInvariants` (`state/invariants.ts:117`) plus domain asserts (`invariants-extra.ts`, `invariants-advanced-systems.ts`).

## Source-verified specifics

- Scoring is NAV-based and bankruptcy-aware: a caller-supplied "completed" outcome cannot select the holding basis for a bankrupt terminal state (`scoring.ts:1034-1037`).
- Inventory (including stored corn) is a NAV asset, and liabilities are subtracted; a sold lot leaves inventory and adds cash, so a sale is NAV-neutral before price effects.
- Continuous-corn memory is bounded to the most recent four seasons and applied once at harvest, so a second season would see the 0.95 factor rather than stacking a second multiplier.

## Gaps

- **Not verifiable without an authorised run.** No fixed seed, no 365-day run, no second season, no guard-path execution. Runtime behaviour is *not re-probed*.
- **Economic viability is not established.** Catalog arithmetic for one acre at the ceiling: revenue 220 bu x 460 c = 101,200 c; seed 33,500 x 1 c = 33,500 c; N 148 x 55 c = 8,140 c; drying 220 bu x ~10 pts x 6 c = ~13,200 c; P/K replacement at 220 bu = (88 x 60) + (66 x 55) = 8,910 c. That leaves ~37,450 c (~$374.50) per acre before lime, crop protection, fuel, freight, insurance, hired work and rent - a real but thin ceiling margin, and the catalog's own economics are `estimate/low`. A fixed-seed run is required before any profitability claim.
- The scripted reference-year baseline is a multi-enterprise artifact and cannot establish corn profitability (the prompt forbids inferring from it).
