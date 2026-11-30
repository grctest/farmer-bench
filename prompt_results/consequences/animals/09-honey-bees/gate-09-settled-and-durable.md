# Gate 9 — Settled and durable (honey bees)

Pollination fees, honey sales, feed/treatment, disposal, liabilities and NAV post once and survive snapshots, replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `manage_bees`, `sell_product`, `sell_direct`, `manageApiaryContracts` and `end_day` are registered; no raw ledger-edit tool exists. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#exportToolSchemas`; `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` |
| Registration/availability predicate | `postLedgerEntry` is the single writer for apiary handlers; `assertLedgerBalanced` validates the ledger; `assertApiaryContracts` validates contract settlement. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`; `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` |
| Handler | `manageBeesCore establish` posts apiary/cash once; `harvestApiaryHoney` settles a honey lot; `createApiarySystem.run` settles contracts once at season end. | `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBeesCore`; `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`; `src/farmbench/engine/bees.ts#createApiarySystem` |
| Engine mutation | `postLedgerEntry` writes balanced rows; `accountBalanceCents` re-derives `finance.cashCents`; contract `settlementCents` is `Number.isSafeInteger`-checked and uses `feeCentsPerHive * colonyIds.length * 0.25` for `booking`. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`; `src/farmbench/engine/bees.ts#createApiarySystem`; `src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE` |
| Scheduler/Night caller | `createApiarySystem.run` is part of the ordered system set; `advancePhase` rolls years without clearing apiary or ledger. | `src/farmbench/engine/systems.ts`; `src/farmbench/engine/clock.ts#advancePhase` |
| Persisted state | `ApiaryPollinationContract`, `ColonyState`, `apiaryColonyHighWater`, `buyerStanding`, stored grade and ledger survive rollover. | `src/farmbench/engine/bees.ts#ApiaryPollinationContract`, `#ApiaryState`; `src/farmbench/engine/apiary-gates.ts#withColonyHighWater`; `src/farmbench/engine/apiary-quality.ts#buyerStanding` |
| Observation/alert | `trialBalanceCents`, `profitAndLossCents`, `balanceSheetCents` expose posted amounts; `get_apiary_quality` shows settlement inputs. | `src/farmbench/engine/ledger.ts#trialBalanceCents`, `#profitAndLossCents`, `#balanceSheetCents`; `src/farmbench/tools/registry/foundation.ts#apiaryQuality` |
| Recovery action | `honeyTradeBlocked` re-checks withdrawal on every retry; `assertApiaryContracts` rejects a tampered `settlementKind`/fee factor. | `src/farmbench/tools/livestock/registry-apiary-harvest.ts#honeyTradeBlocked`; `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` |
| Buyer/disposal gate | Grade and standing gates run before cash post; `HONEY_CARRYOVER_STORAGE_CENTS_PER_LB_WEEK` accrues unsold honey carry cost that NAV includes. | `src/farmbench/engine/apiary-quality.ts#buyerChannelGate`, `#buyerStanding`; `src/farmbench/engine/bees.ts#HONEY_CARRYOVER_STORAGE_CENTS_PER_LB_WEEK` |
| Ledger/NAV settlement | `computeNav`, `forcedLiquidationNav`, `reconcileNavBreakdown` and `assertNavBreakdownReconciles` recompute replay-consistent terminal values, including `honeyGradeCents`. | `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#reconcileNavBreakdown`, `#assertNavBreakdownReconciles`, `#environmentalQualityBreakdown` |

Verdict: Fully functional
Evidence class: source-verified
