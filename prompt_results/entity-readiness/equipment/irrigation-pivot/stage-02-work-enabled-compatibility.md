# Stage 02 — Work enabled and compatibility — Irrigation pivot

**Stage verdict: Fully functional (source-verified).** Field binding is state-derived, not a caller target.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `irrigate_run`/`winterise_irrigation` capabilities | `catalog/data/equipment.json`; `equipment.ts#EQUIPMENT_OPERATIONS:8` | source-verified |
| `checkMachineConfigure` binds installed field; order names that field | `machinery.ts#checkMachineConfigure:701`; `scheduler/machine-capability.ts:290-320` | source-verified |
| `irrigate_run` changes field water balance through crop decision path | `field-work.ts`; `water-rights.ts#irrigationWindowAdvice` | source-verified |
| Field A pivot cannot irrigate field B without reinstall | `scheduler/machine-capability.ts:301-315` (`enablingTool: configure_machine`) | source-verified |

## Complete trace
- **Public tool/action:** `configure_machine`, `create_irrigation_work_order`, `activate_work_order`.
- **Registration/availability:** one entry per action; field binding from `machine.configure`.
- **Handler:** activation rejects a field mismatch with `enablingTool: configure_machine` (reinstall).
- **Engine mutation:** irrigation order writes field water balance; no caller target label.
- **Scheduler/Night:** water-rights gates at activation and Night.
- **Persisted state/invariants:** installed-field binding persists.
- **Observation/alert:** field water/irrigation window observable.
- **Ledger/NAV:** pumping posts electricity expense from state.
- **Evidence class:** source-verified.
