# Gate 7 — Recoverable at real cost

**Verdict: Fully functional (source-verified).**

Recovery is a paid action stamped once, with bounded gain and retained residual damage.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `husbandry_task`, `manage_dairy`, `dry_batch`, `calibrate_equipment` |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeToolCore` |
| Engine mutation | `care.ts#recordCareTask` (health delta gated by `alreadyPaidToday`), `livestock-health.ts#recordTreatment` |
| Scheduler / Night caller | Night tick |
| Persisted state | `HerdCareState`, `HerdState.treatments`, `InventoryLotState.heatDamageApplied` |
| Observation / alert | `namedDeadlines` |
| Recovery action | `recordTreatment`, `dryGrainLot`, repair, cleanup |
| Buyer / disposal gate | `livestockSaleGate` (withdrawal) |
| Ledger / NAV settlement | `postLedgerEntry` |
| Exact source symbol | `src/farmbench/engine/care.ts#careTaskClaimedThisDay` |
| Evidence class | source-verified |

## Notes
- `recordCareTask` caps same-day recovery at one health credit (`care.ts:538,589`), so repeated chores
  cannot stack multi-day debt recovery.
- `recordTreatment` produces a deterministic id `TRT-<group>-<tick>[-suffix]` (`livestock-health.ts:164`)
  so a retry is the same treatment, and `withdrawalTicksRemaining` keeps the sale block after treatment.
- Residual damage is retained: `heatDamageApplied` is carried on re-drying (`drying.ts:538-571`).
