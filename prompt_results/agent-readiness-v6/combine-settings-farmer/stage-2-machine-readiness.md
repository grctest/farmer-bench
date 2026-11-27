# Stage 2: Machine readiness

Trace service intervals, parts/downtime, grounded machines, cold starts, fuel reserve, Night service and paused-order recovery.

**Stage verdict: Fully functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`schedule_maintenance` (machinery.ts `machinery/E`), `repair_machine` (machinery-repair.ts M/A/E), `manage_shop` (shop.ts M/A/E), `calibrate_equipment`/`refuel` (machinery-logistics.ts M/A/E).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | machinery.ts; machinery-repair.ts; shop.ts; machinery-logistics.ts | source-verified | Pass — one entry each |
| Executed | machinery.ts#repairQuoteCents:855/#repairDowntimeDays:824 → machinery-repair.ts:256-267 | source-verified | Pass |
| Effective | machineGrounded→scheduler/capacity.ts:149/217/257 | source-verified | Pass |
| Observable | get_machinery_status grounded | source-verified | Pass |
| Recovery | runner/scripted-recovery.ts resume | source-verified | Pass |
| Settled/durable | repair ledger posting | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `schedule_maintenance` (E), `repair_machine` (M/A/E), `manage_shop` (M/A/E), `calibrate_equipment` (M/A/E), `refuel` (M/A/E)
- **Registration and availability predicate:** Active machinery domain, cash/parts checks; `schedule_maintenance` only in phase E.
- **Handler / dispatcher validation & normalization:** Repair computes downtime, parts delay and quote before charging.
- **Engine mutation:** Condition restored; grounded flag cleared.
- **Scheduler / Night caller:** Fleet pass applies wear and breakdown hazard (machinery-system.ts:368/384).
- **Persisted state and invariants:** Machine state persisted and validated.
- **Observation / alert / recovery:** Paused orders expose repair/refuel enabling tools.
- **Ledger / NAV settlement:** Repair and fuel costs posted once.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
