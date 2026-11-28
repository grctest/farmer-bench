# Stage 11 — Failure modes

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Wet-lot rejection | `src/farmbench/engine/elevator.ts:362-487` | source-verified |
| `SLOT_FULL` / `OUT_OF_HOURS` | `src/farmbench/tools/registry/logistics.ts:625-636,1195-1206` | source-verified |
| Ticket replay guard | `src/farmbench/tools/registry/logistics.ts:1325-1351` | source-verified |
| Grade/dock haircut real | `src/farmbench/engine/elevator.ts:301-362,871-935` | source-verified |
| Missing named person ID | `elevator.ts`'s absent catalog row: EL-01 | source-verified |

## Complete trace

- All named failures are representable and rejected before mutation; codes are specific (`ELEVATOR_REJECTED`, `SLOT_FULL`, `OUT_OF_HOURS`, `ALREADY_SETTLED`).
- Guard paths fail safely: no cash mint, no duplicate receipt in `settle_elevator`, no silent standing reset.
- Recovery through public tools (`dry_batch`, `regrade`, `schedule_delivery`, next day) — yes.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Named failures consequential — yes. Guard paths safe — yes. Recovery actionable — yes.

## Findings raised here

- EL-01 (Medium), EL-03 (Low), EL-04 (Low).
