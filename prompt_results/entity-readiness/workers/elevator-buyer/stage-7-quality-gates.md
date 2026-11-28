# Stage 7 — Safety and compliance analogue: moisture, dockage and grade haircuts

**Verdict: Mostly functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `buyerDispositionForMoisture` gate | `src/farmbench/engine/elevator.ts:362-487` | source-verified |
| Canonical grade discount table | `src/farmbench/engine/elevator.ts:301-362`; `grade-discounts.ts` | source-verified |
| Cracked grain / bin mixing dockage | `src/farmbench/engine/elevator.ts:319-362` | source-verified |
| Ticket reflects deductions | `src/farmbench/engine/elevator.ts:871-935` | source-verified |
| Observation before delivery | `src/farmbench/tools/registry/logistics.ts:241,625-636` | source-verified |

## Complete trace

- `elevatorMoistureDisposition` returns reject/dry/dock dispositions; `assertLotSaleable` blocks unsaleable lots; grade/dockage deductions printed on the ticket.
- Gates are state-derived and observable via slot/delivery tools; a caller cannot pass a held/unsafe lot as clean.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Real haircuts/rejections — yes. Shrink/dockage reduce settled amount — yes. Gates persist on settlement — yes.

## Findings raised here

- None beyond `findings-and-fixes.md`.
