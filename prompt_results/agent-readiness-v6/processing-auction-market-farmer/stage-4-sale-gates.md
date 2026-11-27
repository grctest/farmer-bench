# Stage 4 — Sale gates (fully functional)

All live-animal, auction, processor, product and carcass outlets consume one authoritative gate with structured codes and enabling tools.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `cull_livestock`, `process_livestock`, `send_to_processing`, `manage_livestock action=auction\|processor_delivery\|sell`, `sell_product` |
| Reachable | Pass | source-verified | livestock/markets domains |
| Executed | Pass | source-verified | `livestockSaleGate` (`engine/livestock-sale-gate.ts`) |
| Effective | Pass | source-verified | codes `STANDSTILL_BLOCK`, `CONTROL_ZONE_BLOCK`, `QUARANTINE_BLOCK`, `WITHDRAWAL_BLOCKED`, `COHORT_MIXED_WITHDRAWAL`, `DEADSTOCK_NOT_SALEABLE`, `CERTIFICATE_REQUIRED`, `IMMATURE_BATCH` (`LIVESTOCK_SALE_GATE_CODES`) |
| Observable | Pass | source-verified | `livestockSaleEnablingTool(code)` maps each block to a real tool; `daysRemaining`, `blockingTreatmentId`, `blockedIds` returned |
| Settled | Pass | source-verified | rejection returned before cash/inventory mutation |
| Repeatable | Pass | source-verified | ordinal/tick arithmetic |

## Trace

The gate order is deliberate: arrival standstill → quarantine → standstill radius/control zone → withdrawal → deadstock → certificate → broiler maturity. `lotFoodSafetyBlock` and `livestockResidueTest` add a per-lot residue gate used by handlers before head removal. `postEvasionFine` is once-only per movement id and clamped to available cash.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| One gate, all outlets | source-verified | `livestock-sale-gate.ts#livestockSaleGate`; caller checks in both processor handlers and auction handler |
| Enabling tools real | source-verified | `livestockSaleEnablingTool` and registered `manage_livestock` actions |

No finding at this stage. No runtime probe.
