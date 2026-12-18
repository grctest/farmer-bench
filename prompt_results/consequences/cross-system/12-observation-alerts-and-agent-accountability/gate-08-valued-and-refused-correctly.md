# Gate 8 - Valued and refused correctly

**Verdict: PASS**

Sale and disposal gates use persisted truth whether or not a warning was shown, and no alert path can suppress reality or clear a gate.

## Chain under test

A refused lot or herd. The agent may have seen the warning, ignored it, or never seen it; the outlet decision must be identical in all three cases, with only the agent's knowledge differing.

## Trace tuple

| Element | Value | Evidence class |
|---|---|---|
| Public tool/action and schema | `sell_spot`, `settle_elevator`, `sell_direct`, `sell_product`, `send_to_processing`, `donate`, cull/auction outlets | committed-artifact (`lat.md/tool-catalog.md`); registry surface source-verified |
| Registration/availability predicate | `availableToolsForState` (phase + domain + state predicates) | source-verified (`registry.ts:1054-1088`) |
| Handler | `src/farmbench/tools/registry/markets.ts`, `markets-specialty.ts`, `market-channels.ts`, `src/farmbench/tools/livestock/registry-livestock-sales.ts` | committed-artifact; gate call sites source-verified |
| Engine mutation | Refusal returns before cash/inventory/head move; accepted path removes quantity/head once | source-verified (call-site ordering); committed-artifact (value removal) |
| Scheduler/Night caller | `src/farmbench/engine/market-system.ts:1612` (Night market settlement) calls `finishedGoodSaleGate` | source-verified |
| Persisted state | Lot quality/refusal fields, herd treatments/quarantine/standstill, liens, contamination stamps | source-verified (`market-sale-paths.ts:200-260`); committed-artifact (full lot shape) |
| Observation/alert | Alerts are a projection only; no gate reads `Observation`. `refusedSaleDisposal` is called with the refusal, not with an alert flag (`market-sale-paths.ts:242-247,596-624`) | source-verified |
| Recovery action | Disposal path (`dispose_expired_finished_good`, `dispose_contaminated_eggs`) is the lawful cure named in the block | committed-artifact (`lat.md/crops.md`, `lat.md/compliance-trade.md`) |
| Buyer/disposal gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate`; `src/farmbench/engine/market-sale-paths.ts#saleRefusalFor`/`#settledLotPriceCents`; `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive` | source-verified |
| Ledger/NAV settlement | Refused lot settles zero payable plus one posted disposal cost; accepted lot posts balanced cash/sales/inventory entries | source-verified (`settledLotPriceCents` branch returns `priceCentsPerUnit: 0`, `refusal`, `disposal`); committed-artifact (posting details) |
| Exact source symbols | `refusedSaleDisposal`, `refusedLotDisposal`, `saleRefusalFor`, `settledLotPriceCents`, `livestockSaleGate`, `finishedGoodSaleGate`, `matchingWithdrawalActive`, `lotConsumptionBlock` | source-verified |
| Evidence class | source-verified for the gate branches and call sites; committed-artifact for handler internals | - |

## Proof

- `settledLotPriceCents` computes its refusal from persisted/crop decisions, persisted refusal and contract mode - never from a caller grade or price - and returns price zero with the disposal descriptor when refused (`market-sale-paths.ts:570-624`).
- `finishedGoodSaleGate` is called at six live outlets including the Night market system, and `livestockSaleGate` at six live livestock/animal-care/market outlets (README lists the exact call sites).
- The ignored-warning comparator is therefore well-defined: ignoring an alert cannot change the gate input because the gate never reads alert state. Only the state the agent would have changed (by acting) differs, and that is the economic result recorded in the matrix.
- `refusedSaleDisposal` is used internally by the settlement branch itself (`market-sale-paths.ts:602,619`), so the zero-payable-plus-disposal rule is not a caller option.
- The `live` "no caller flag clears a gate" claim is supported structurally: gate inputs are `FarmState` slices and the lot/clock; no `Observation`, prompt window or alert flag is in any gate signature at the verified call sites.

## Gaps

None for correctness. The disclosure caveat that the refusing gate may fire without a pre-emptive alert on the same entity is OBS-11 at gate 4.
