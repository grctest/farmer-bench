# Stage 13 - Profit, invariants and repeatability

**Stage question:** Can a fixed-seed 365-day `corn_early` season be reconciled from the -4% seed SKU, 150 lb/ac N, P/K/lime, crop protection, planting, fuel, drying/shrink, freight, insurance and hired work through the graded 460c/bu sale, receivables, inventory and NAV - and does the frost-flexible 195 bu/ac / 96% yield / 55% disease hybrid earn its place only where frost escape matters, repeat in a second season, and fail safely on guard paths?

**Evidence base:** source-only; no runtime probe. The economic figures below are **source-derived arithmetic** from published catalog constants, not a run result. No fixed-seed 365-day run was executed (not authorised).

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | PASS | source-verified | Every phase has tools for plant, tend, harvest, store and sell; ledger/NAV/scoring reads are registered. |
| Reachable | PASS (static) | source-verified | A standard opening provides fields, cash, machines and operators; no missing capability was found for the spot path. |
| Executed | NOT PROBED | - | No dispatcher session was run. |
| Effective | PARTIAL | source-verified | The annual loop is wired, but direct/co-op/food-hub channels, the replant trigger and the seed discount weaken the entity's economics. |
| Observable & recoverable | PASS (static) | source-verified | Guard paths exist with codes and enabling tools: late/voided planting, untrafficable field, broken combine, wet bin, refused lot. |
| Settled & durable | PASS (static) | source-verified | Ledger is double-entry and invariant-checked; NAV is dual-basis; field history is bounded and persists across years. |
| Repeatable & economical | NOT PROBED | - | No second season was run. |

## Evidence matrix

| Claim | Evidence (file:line / symbol) | Class | Verdict |
|---|---|---|---|
| Every money move is balanced double entry | `engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced` | source-verified | confirmed |
| NAV is scored on holding and forced bases | `engine/scoring.ts#scoreFarmRun`, `#computeNav`, `#forcedLiquidationNav`, `#computeDetailedNav` | source-verified | confirmed |
| Bankruptcy gate is single-authority | `engine/scoring.ts#bankruptcyReason`, `#isBankrupt` | source-verified | confirmed |
| Every validated tick/snapshot is invariant-checked | `engine/state/invariants.ts#assertStateInvariants`; `engine/tick.ts#runTick` | source-verified | confirmed |
| Rotation interval 1 and continuous-corn penalty are durable history inputs | `engine/crop-quality.ts:1643-1659`; `engine/yield.ts:46-86`; `engine/field-history.ts#rotationAcceptance` | source-verified | confirmed |
| Unharvested carry-over penalises the next season | `engine/field-history.ts#unharvestedCarryoverFitnessFactor`; `engine/crop-completion.ts:818-825` | source-verified | confirmed |
| Late/post-deadline planting is priced and voids coverage | `engine/timing-curves.ts:1019-1032`; `engine/crop-completion.ts:834-844` | source-verified | confirmed |
| Untrafficable field is refused (override priced) | `tools/registry-work-order-planting.ts:797-807`; `tools/registry/field-work.ts#closedWindowBlock` | source-verified | confirmed |
| Broken combine pauses/refuses work and needs repair | `engine/machinery.ts#machineGrounded`, `#machineWorkRateFactor`; scheduler capacity docs `lat.md/scheduler.md:98` | source-verified | confirmed |
| Wet bin blocks sale and names drying | `engine/elevator.ts:456-514`; `tools/registry/markets-tool-sell-spot.ts:460-507` | source-verified | confirmed |
| Fixed-seed 365-day run reaches terminal state | none - no run executed | - | NOT PROBED |
| Second-season durability | none - no run executed | - | NOT PROBED |
| Catalog gross at the 195 ceiling | 195 x 460 = 89,700c/ac | source-derived arithmetic | upper bound only |
| Nitrogen cost at the 150 lb reference | 150 x 55 = 8,250c/ac (`catalog/data/products/fertilizer.json`) | source-derived arithmetic | confirmed |
| Seed purchase at the 1c/seed floor | 33,500 x 1 = 33,500c/ac (`catalog/data/products/seed.json`) | source-derived arithmetic | confirmed |
| Catalog margin-table variable cost (10% gross seed + N) | 8,970 + 8,250 = 17,220c/ac; margin 72,480c/ac | source-derived arithmetic | optimistic (uses ceiling gross) |
| Break-even yield on that variable cost | 17,220 / 460 = 37.43 bu/ac | source-derived arithmetic | confirmed |
| Same margin at the 96% variety yield | 187.2 x 460 = 86,112c; margin 68,892c/ac | source-derived arithmetic | optimistic |
| Margin using actual seed purchase | 89,700 - 33,500 - 8,250 = 47,950c/ac | source-derived arithmetic | optimistic |

## End-to-end trace

1. **Public tool.** A season path uses `buy_machine`/`hire_contractor`/`order_input`, `plant_field`, `fertilise_field`, `spray_field`, `scout_field`, `irrigate_field`, `harvest_field`, `store_grain`, `manage_storage`, `haul_load`, `schedule_delivery`, `sell_spot`/`sell_direct`/`settle_elevator`, `sign_marketing_contract`, `pay_payroll`, `file_tax_return`, `end_phase`/`end_day`.
2. **Schema / registration / availability.** All are in `TOOL_REGISTRY` and filtered by `availableToolsForState`; no missing entry was found for the spot path.
3. **Handler.** Each handler validates state-derived inputs and delegates to engine settlement (see stages 05-12).
4. **Engine mutation.** `runScheduler` completes work orders; `createAgronomySystem`, `createMarketSystem` and `createFinanceSystem` run the Night passes; `postLedgerEntry` records money.
5. **Scheduler / Night.** Canonical order is fixed by `engine/tick.ts#CANONICAL_SYSTEM_ORDER`.
6. **Observation.** `buildObservation` plus `get_nav_breakdown`, `get_insolvency_status`, `get_upcoming_obligations` give the agent the season picture.
7. **Ledger / NAV.** `scoreFarmRun` folds opening and terminal NAV on both bases; `terminalSettlementPosting` settles forced liquidation.
8. **Invariants.** The hub runs at every Night close and snapshot read.

## Source-verified specifics

- The frost-flexibility thesis is supported statically: `corn_early` has a 175 C-day shorter catalog season than `corn` (1,250 vs 1,425) and an earlier harvest window, while frost kill stops at `mature`. The frost-escape margin is published in field status. Whether that advantage outweighs the 25 bu/ac lower ceiling and the 55% disease trait is an economic question that requires a fixed-seed run.
- The 195 ceiling base is lower than corn's 220, but multiplicative zone/establishment factors mean realized yield is not hard-capped at 195 (F-18).
- Channel access is asymmetric: the spot elevator and `ip_corn` accept the hybrid; the co-op and direct/CSA/food-hub channels do not (F-01). That narrows the marketing strategies the benchmark farmer can actually execute.
- The catalog arithmetic is positive at the ceiling under any of the three cost bases above, with a low break-even yield (~37 bu/ac). It says nothing about a realized season, where `cumulativeQuality`, weather, price movement, fixed machinery cost and interest can swamp it. The committed reference year is not profitable (all three reference attempts are `profitable: false` in `docs/reference/scripted-year-baseline.json` per `lat.md/scoring.md:83`), but that is a whole-farm scripted reference, not a `corn_early` result.

## Gaps

- No fixed-seed 365-day `corn_early` run exists, so the overall verdict cannot be "Fully functional" on the repeatability/economy gate, and no profitability claim is made.
- F-01, F-02, F-04, F-07 all reduce the realistic upside versus the prompt's model of the entity.
