# Gate 10 - Repeatable and economical

**Verdict: Partially functional.** Cross-year keys are year-scoped, so a second season can post its own lawful obligations without colliding with the first. No source-visible harness fault was found in the audited paths. The economics are real costs, not income, but several published costs are unreachable or repeatable.

## Complete trace tuple

| Tuple element | Record |
|---|---|
| Public tool/action and schema | All tools in gate 1; the repeatability question is whether the same call in year 2 behaves lawfully. |
| Registration/availability predicate | Phase/state gates reset with the new year (e.g. claim windows, `FOOD_BANK_INTAKE_PHASES`). |
| Handler | Same handlers; year comes from `state.clock`. |
| Engine mutation | Year-scoped keys embed `clock.yearIndex`, so a year-2 obligation gets a fresh key while the year-1 posting stays history. |
| Scheduler/Night caller | Same Night passes; `insuranceSettlementNight` only on day 365 of each year; `settlementSweepsNight` every Night. |
| Persisted state | Year-scoped applications/funds plus permanent stamps (holds, standing, spills). |
| Observation/alert | `namedDeadlines` and notices re-derive from the current year. |
| Recovery action | Same. |
| Buyer/disposal gate | Same. |
| Ledger/NAV settlement | Each year posts once; `computeNav` carries the cumulative consequences (lower cash/inventory, higher payables). |
| Exact source symbol | `src/farmbench/engine/clock.ts#advancePhase`, `src/farmbench/engine/insurance-engine.ts#preventedPlantingPaidKey`, `src/farmbench/engine/finance/obligations-night.ts#uncoveredObligationOnceKey`, `src/farmbench/engine/waste-system.ts#wasteLiabilityPostedKey`. |
| Evidence class | source-verified; no second-season runtime evidence. |

## Cross-year repeatability evidence

- Spill liability is deliberately **not** year-scoped: `wasteLiabilityPostedKey(spillId)` is a cumulative counter, so a remainder carried past rollover is never re-charged or lost (the fix for the prior audit's F-08-01). Per-tick once keys include the year, so a new year can accrue the remainder.
- Prevented-planting, non-crop settled, uncovered obligation, notice-fine and inspection keys all include the crop year. A year-2 event can pay; a year-1 replay cannot.
- Donation transfer ids include year and day; food-bank capacity resets each Night while receipts persist.
- Holds and treatments are tick-based, so they persist into year 2 until their clocks expire.
- `processorSlotLedgerKey` includes the year, so capacity does not leak across years.

## Support-cost evidence (separate from economic viability)

| Cost | Cents | Reachable caller |
|---|---|---|
| Waste inspection duty | 1_500..350_000 per kind | Night inspection |
| Spill penalty | 500/unit, 50_000/Night | Night spill loop |
| Spill cleanup | 45_000 | `contain_spill` |
| Container return | 4_000 | `collect_waste` / `contain_spill` |
| Dead-stock duty | 22_000 | Night inspection |
| Disposal compounding | 1_500 growing to 30_000/Night | `advanceDisposalCompounding` |
| Late disposal fine | 15_000 | `husbandry_task dispose` |
| Hard disposal | 2_500 + book value | `dispose_expired_finished_good` |
| Egg disposal | 2_500 | `dispose_contaminated_eggs` |
| Pollution rider premium | 10% of cap | `activate_pollution_rider` |

These are all expense-side; none credits an income account. Whether the farm can afford them is an economic-viability question outside this gate - the evidence here is only that the costs are real, integer-cent and bounded.

## Gaps

**G-10a (Low) - repeatable charge without a once key.** `collect_waste` calls `chargeWasteDuty(..., 'container_return')` with no once key and no same-day guard; each call costs 4_000 and restamps the pickup. Recorded as F-08-07.

**G-10b (Low) - unreachable duties.** Nine of the eleven `WASTE_DUTY_KINDS` can never be in the inspection's `missed` list (only `spill_cleanup` and `dead_stock` can). A collection miss costs nothing by itself. Recorded with F-08-04.

**G-10c (Low) - undocumented always-on compounding.** `enableDisposalCompounding` is validated but never read, so the documented opt-in does not exist. Recorded as F-08-08.

**G-10d (Info) - no harness fault found by source reading.** Every audited range guard throws a typed error (`ToolInputError`/`FarmBenchError`/`RangeError`) inside handlers that pre-check or that `classifyToolError` maps; no unhandled throw was found in the disposal/donation/insurance paths. This is not a runtime-probed claim, and a second-season run was not authorized.
