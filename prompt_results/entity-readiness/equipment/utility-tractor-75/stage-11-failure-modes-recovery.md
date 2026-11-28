# Stage 11 — Failure modes and recovery — Utility tractor (75 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: breakdown/grounding pause with enabling tools | `engine/machinery-system.ts:508-514`; `observe-alerts.ts:2263-2265` |
| source-verified: empty tank / `POWER_UNIT_REQUIRED` for implements | `tools/registry/machinery-logistics.ts:550-565` |
| source-verified: configure rejection `IMPLEMENT_INCOMPATIBLE` / `UNKNOWN_HEADER` | `engine/machinery.ts#checkMachineConfigure:701` |
| source-verified: lien-blocked sale, missing parts, overdue calibration | `tools/registry/machinery-auction.ts`; `machinery-repair.ts`; `machinery-system.ts:1064-1076` |

## Full implementation trace

**Public tool/action.** Work orders, `refuel`, `repair_machine`, `calibrate_equipment`, `lay_up_machine`, sale tools.

**Registration/availability.** Each guard returns a specific code before mutation; incoming state is returned unchanged on rejection.

**Handler → engine mutation.** Breakdown sets `outOfService` and pauses bound orders; empty tank blocks work with a `refuel` path; implements without an on-board tank return `POWER_UNIT_REQUIRED`; incompatible configure returns a named code; overdue calibration produces a notice with `calibrate_equipment`; missing parts or a lien block reject repair/sale with prerequisites. A rejected work order consumes no hours, cash or inventory.

**Scheduler/Night.** No harness crash path found in the rejection branches; retries work after prerequisites are satisfied.

**Persisted state/invariants.** No partial postings; integer state preserved.

**Observation/alert.** Every rejection names an actionable next tool.

**Ledger/NAV/settlement.** No cash or NAV movement on rejection.

## Conclusion

All enumerated failure modes fail safely and are recoverable. Fully functional. Evidence class: **source-verified**; no dispatcher probe.
