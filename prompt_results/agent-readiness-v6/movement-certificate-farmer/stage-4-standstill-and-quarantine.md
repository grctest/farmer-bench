# Stage 4 — Standstill and quarantine

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do `report_disease`/`reportable_disease`/`disease_order`, `standstill_status` and the Night disease clock block movement and sales non-destructively with observable recovery?

## Trace

| Element | Value |
|---|---|
| Public tools | `manage_livestock action=report_disease|reportable_disease|disease_order|standstill_status` |
| Engine | `src/farmbench/engine/livestock-reportable.ts#orderStandstill`, `#REPORTABLE_STANDSTILL_DAYS` (30), `#insideControlZone` (6.2-mile zone after an order), `#standstillStatus`; `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`, `#herdQuarantined` |
| Movement/sale | `issueMovementCertificate` refuses under standstill; `livestockSaleGate` reports the stable standstill/control-zone/quarantine codes
| `unreported: true` | only HPAI on layer/broiler; leaves an evasion marker priced by the sale gate (`movementEvasionFromHerd`), not a free bypass
| Persisted state | reportable orders, control zone miles, quarantine
| Observation | standstill clock and enabling tool
| Ledger/NAV | none until a sale
| Invariant | `assertLivestock`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.
