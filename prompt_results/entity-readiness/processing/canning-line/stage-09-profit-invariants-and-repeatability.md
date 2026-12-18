# Stage 9 — Profit, invariants and repeatability

Verdict: **Not verifiable** for a fixed-seed 365-day entity result (no runtime probe authorized). Technical support and source-derived unit economics are reported separately. All arithmetic is **source-verified derivation**, not a seeded run.

## Evidence matrix

| Gate | Result | Evidence class | Exact source symbol |
|---|---|---|---|
| Invariants on tick | Full hub plus cheap summary tier run each tick; `assertValueAddedState` is in the hub | source-verified | `engine/tick.ts#runTick :109-118`; `state/invariants.ts:158`; `state/invariants-extra.ts:958-1009` |
| Ledger/NAV | Ledger cash equals `finance.cashCents`; inventory and structure buckets sum once | source-verified | `state/invariants.ts#assertUniqueIds :1356-1377`, finance sweep; `engine/scoring.ts#computeNav :771-803`, `#navAssetTotalCents :1379-1384` |
| Line/batch persistence | No year reset of `valueAdded`; `batchSequence` high-water retained; capacity keyed by year-day | source-verified | `ValueAddedState :668-678`; `processValueAddedBatch :955-959`, `:1137-1154` |
| Second season | Line and structure persist; a new batch can be minted in year 1; expiry becomes reachable then (stage 4) | source-verified (arithmetic) | `value-added-processing.ts#advanceProcessingNight :1202-1205`; no `valueAdded` reset writer in `src/farmbench/engine` |
| Capital | 3,200,000¢ posted once, structure resale basis 3,200,000¢ | source-verified | `buildProcessingLine :759-783` |
| Processing cost | 14 min/kg × 25¢/min + 310¢/kg energy = 660¢/kg raw input | source-verified | `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE :398`; `PROCESSING_LINES.canning :87-88`; `processValueAddedBatch :1019-1024` |
| Sale value | 1,200¢/kg from the single engine register | source-verified | `finishedGoodPriceCentsPerKg :206-214`; `PROCESSING_LINES.canning.salePriceCentsPerKg :104` |
| Fixed-seed 365-day result | **Not re-probed**; no dispatcher run, no NAV/profit artifact generated for this entity | n/a | operator constraint; no runtime claim made |

## Complete trace

- **Public tool/action and exact schema.** The profit loop uses `build_processing_line` → `process_value_added_batch` → `get_value_added_status` → `sell_direct`/`sell_product` → `dispose_expired_finished_good` (stages 2–8), plus read tools `get_nav_breakdown` and `get_observation`. `get_value_added_status` is the only processing status tool; no separate "profit" tool exists for this entity.
- **Registration / availability predicate.** All five tools are single admitted registry entries with the phase/domain predicates already traced; `get_nav_breakdown` is an observe-domain read (`lat.md/tool-catalog.md#Observation and memory`).
- **Handler.** Handlers are the stage 2–5 bodies; none accepts a caller price, quantity, grade, capacity or date.
- **Engine mutation.** Build posts capital; batch posts transformation cost and mints the lot; sale posts cash/crop-sales; Night posts the cash-neutral write-down; disposal posts the costed write-off. Each posting is balanced and single-writer for its event (except the idempotency gap F-03).
- **Scheduler/Night caller.** `labor-system.ts#runNightDomainPasses :533` (processing) and `:535` (post-harvest); `engine/finance-system.ts#createFinanceSystem` runs the Night finance composer; `tick.ts#runTick :83-119` applies all systems in `CANONICAL_SYSTEM_ORDER` and then invariants.
- **Persisted state and invariants.** `extendedSystems.valueAdded` (lines, batches, sequence, day counters), `state.inventory`, `state.structures`, `state.ledger`, `finance.cashCents`; the hub check `assertValueAddedState` caps lines/batches and validates ids, sequence and dates (`invariants-extra.ts:958-1009`). Inventory lots are unique (`invariants.ts:1374-1377`).
- **Observation/alert.** `get_value_added_status` publishes expected revenue and shelf-life remaining; `get_nav_breakdown` reconciles `NavBreakdown` parts; alerts name the next enabling tool (stage 7).
- **Ledger/NAV settlement.** `computeNav` sums `inventory` lot values and `structures` resale values (`:771-803`), applies `FORCED_LIQUIDATION_HAIRCUTS` for the forced basis (`:1055-1089`), and `reconcileNavBreakdown`/`assertNavBreakdownReconciles` keep parts equal to the whole. `season/attempt.ts#terminalSettlementPosting` posts forced-basis payouts only. The line structure is counted once (cash fell when it was bought); the finished lot value is counted once in inventory; the sale moves inventory to cash with a balanced crop-sales posting.

## Source-derived unit economics (not runtime-probed)

Assumptions are all current source values; no seed outcome is claimed.

| Quantity | Derivation | Value |
|---|---|---|
| Raw capacity | `PROCESSING_LINES.canning.capacityKgPerDay` | 240 kg/day |
| Finished output | `240 × 0.9` yield | 216 kg/day |
| Gross sale value | `216 × 1,200¢` (engine register, `sell_product` flat path) | 259,200¢/day |
| Labour | `240 × 14 min × 25¢/min` (no `/60`) | 84,000¢/day |
| Energy | `240 × 310¢/kg` | 74,400¢/day |
| Packaging (optional) | `240 × 3¢/kg` | 720¢/day |
| Raw input value (potato reference) | potato 1,200¢/cwt (`catalog/data/crops/potato.json`), 1 cwt = 45.359 kg → 26.46¢/kg; `240 kg ≈ 5.291 cwt` | ≈ 6,350¢/day |
| Finished lot book value | raw + labour + energy (packaging excluded) | ≈ 164,750¢ ≈ 762.7¢/kg |
| Gross margin per full day | 259,200 − 164,750 | ≈ 94,450¢/day |
| Capital payback | 3,200,000 ÷ 94,450 | ≈ 34 full-capacity days |
| Opening cash headroom | `STARTING_CASH_CENTS` 10,000,000 (`scenario.ts:82`) − 3,200,000 build | 6,800,000¢ ≈ 43 days of transformation cost before sales |

- `sell_direct` may add a channel premium scaled by standing (`market-channels.ts:1192-1196`); the table uses the conservative flat register path.
- Raw supply is not assumed free: the 5.291 cwt/day needed equals 550 cwt/ac potato yield (`potato.json`) ÷ ~104, so roughly 3.5 acres can supply a year of full-capacity canning. This is catalog-derived, not a seeded supply check.
- No fixed-seed run was executed, so **economic viability for the entity is not established**; the arithmetic shows the profile is not structurally impossible and that the register price exceeds cost basis by a wide margin under the stated catalog assumptions.

## Technical support (separate result)

Technically the loop is present: build charges capital and creates a NAV-bearing structure; batch consumption, yield, ids, capacity and costs are engine-owned; the register price and gate are caller-proof at every outlet; Night spoilage and notices run; invariants and NAV include the assets. The two High gaps (F-01 grade truth, F-02 phantom recovery) and three Medium gaps (F-03, F-04, F-05) prevent a "fully functional" verdict but do not block the core build→process→sell path.

## Limits

- No `bun test`, no full check chain, no dispatcher probe, no live provider. Runtime behavior was not re-probed.
- The only within-horizon impossible mechanic is 365-day spoilage (stage 4); a second-season continuation is required to observe it.
