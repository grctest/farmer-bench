# Stage 4 — Standstill and quarantine (Fully functional)

Reportable disease orders block movement and sales; rejection is non-destructive and recovery is observable.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | aliases `report_disease`/`reportable_disease`/`disease_order`, `standstill_status` |
| Executed | Pass | source-verified | `orderStandstill` (`livestock-reportable.ts`), `standstillStatus` (`livestock-reportable.ts`) |
| Effective | Pass | source-verified | `livestockSaleGate` honours quarantine/standstill; Night disease clock advances |
| Recoverable | Pass | source-verified | `standstill_status` readout; `REPORTABLE_STANDSTILL_DAYS` bounded |

## Trace

`REPORTABLE_STANDSTILL_DAYS` sets the order length; `standstillStatus` exposes active clocks; `unreported:true` is recorded as a violation, not a legal bypass. Rejections leave state unchanged.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Disease orders block movement/sale | source-verified | `livestock-reportable.ts#orderStandstill`, `livestock-sale-gate.ts` |

No open finding. No runtime probe.
