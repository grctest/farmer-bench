# Stage 9 — Failure modes and recovery (`skid_loader_blade`)

**Stage verdict:** Partially functional. Missing machine, grounded unit, breakdown, lien-blocked sale and in-use sale are specific and recoverable; empty-tank and cold-start refusals are unreachable for this entity (SLBLADE-001, SLBLADE-006). Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Failure | Rejection code / symbol | Evidence class | Result |
|---|---|---|---|
| Missing attachment / machine | `UNKNOWN_MACHINE` in `buy`/`sell`/`configure`/`lay_up` handlers; `UNKNOWN_EQUIPMENT` at buy | source-verified | Recoverable (`buy_machine`) |
| Mismatched job | `IMPLEMENT_INCOMPATIBLE` in `checkMachineConfigure:744-755` and `machine-capability.ts:502-537` | source-verified | Recoverable (`configure_machine`) |
| Grounded site / machine | `MACHINE_OUT_OF_SERVICE` + `repair_machine` (`machine-capability.ts:145-157`) | source-verified | Recoverable |
| Empty tank | `FUEL_EMPTY` (`machine-capability.ts:245-260`) guarded by `machine.fuelTankL !== undefined` | source-verified | **Not reachable** — SLBLADE-001 |
| Breakdown | `paused_operator` `machine breakdown` (`scheduler/index.ts:414-431`); alert names `repair_machine` + `activate_work_order` | source-verified | Recoverable |
| Cold-start refusal | `COLD_START_REFUSED` (`machine-capability.ts:226-244`) guarded by `winterDiesel === false` | source-verified | **Not reachable** — SLBLADE-006 |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` (`machinery.ts:1493-1507`) with `release_lien` | source-verified | Recoverable |

## Full trace

- **Public tool / schema:** all rejection paths are handler returns (no throws), so `runner/dispatcher.ts#invokeTool` records a non-destructive result with unchanged state.
- **Availability / execution:** activation and Night re-validation share `machineCapabilityVerdict`, so a guard state cannot be bypassed mid-order.
- **Engine mutation:** rejection branches return the incoming `state`; `paused_operator` orders remain resumable after repair/refuel; `MACHINE_IN_USE` sale is blocked until `cancel_work_order`.
- **Observation:** `observe-alerts.ts` publishes actionable enabling tools; `NOTICE_TOOL_BY_CODE:2003` maps codes to live tools.
- **Recovery paths:** `repair_machine`, `schedule_maintenance`, `configure_machine`, `buy_machine`, `release_lien`, `activate_work_order`, `unlay_machine`.

## Finding references

- SLBLADE-001 (High), SLBLADE-006 (Medium), SLBLADE-004 (Medium).
