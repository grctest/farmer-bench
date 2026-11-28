# Stage 2 — Machine readiness (combine-settings farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

Service intervals, parts/downtime, grounded machines, cold starts, fuel reserve, Night service and paused-order recovery are source-supported.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `schedule_maintenance` (E) / `repair_machine` (M/A/E) | `machinery.ts:1644` / `machinery-repair.ts:45` | source-verified |
| `manage_shop` (M/A/E) | `shop.ts:26` | source-verified |
| `calibrate_equipment` / `refuel` (M/A/E) | `machinery-logistics.ts:110` / `:487` | source-verified |
| Repair/wear/grounding helpers | `machinery.ts#repairMachine:360/#repairQuoteCents:855/#machineGrounded:578/#coldStartFailureRisk:1307` | source-verified |
| Axle limit owner | `calibrated-livestock.ts#axleLimitLb:499` | source-verified |

## Complete trace

- **Public tool/action & schema:** five tools, phases E/M-A-E, single-registered.
- **Registration & availability:** owners above; gated by machine ownership/cash/parts.
- **Handler:** schedule/repair/calibrate/refuel mutate machine state and ledger.
- **Engine mutation:** wear, downtime, parts delay and grounding applied.
- **Scheduler/Night caller:** Night service advances intervals; paused orders resume when machine ready.
- **Persisted state/invariants:** machine condition persists; unique maintenance IDs.
- **Observation/alert:** `get_machinery_status` and notices disclose readiness.
- **Ledger/NAV settlement:** repair parts/fuel post once.
- **Exact source symbols:** `machinery.ts#repairMachine/#machineGrounded`, `machinery-system.ts#createMachinerySystem`, `calibrated-livestock.ts#axleLimitLb`.

**No finding.** Fleet recovery and current axle-limit owner verified.
