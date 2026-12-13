# Gate 7 - Recoverable at real cost (oats)

**Verdict: Pass.** Replant (oats has a published trigger), spray, drying/aeration and diversion are reachable and priced.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `replant_field`, `get_replant_advice`, `spray_field`, `manage_storage`, `sell_grain`, `terminate_crop`, `graze_cover_crop`. |
| Registration and availability predicate | `TOOL_REGISTRY`; replant requires a failed/thin stand (`crop-completion.ts` :759-765); oats trigger guarded by `hasReplantTriggerForCrop`. |
| Handler | `crop-completion.ts#applyPlantCompletion` replant branch; `timing-curves.ts#replantEconomics` (:887); `drying.ts#dryGrainLot`; `intercropping.ts#grazeCoverCrop`. |
| Engine mutation | Seed consumed, stand reset; drying conserves dry matter and charges fuel; diversion consumes the lot at the failed price; grazing converts companion forage to feed/manure. |
| Scheduler/Night caller | Work-order completion; Night shrink. |
| Persisted state | New stand, seed inventory, ledger, lot grade/moisture, companion records. |
| Observation/alert | `get_replant_advice`, wet/silo notices. |
| Recovery action | The actions above. |
| Buyer/disposal gate | `settledLotPriceCents`; failed-lot price. |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`. |
| Exact source symbols | `timing-curves.ts#REPLANT_TRIGGERS.oats` (:548-555), `#replantTriggered` (:597), `#replantEconomics` (:887); `drying.ts#estimateDrying` (:455), `#clearWetClockIfDry` (:430). |
| Evidence class | source-verified. Runtime not re-probed. |

## Boundedness

- Replant pays real seed plus work-order cost and does not refund the old stand's crust/vigor damage.
- Drying charges a real per-bushel cost and conserves dry matter; aeration can only lower moisture toward equilibrium.
- Feed diversion keeps the lot id and the failed-lot discount; no relabel restores the premium.
- Termination is free and leaves no record (see OO-H1).
