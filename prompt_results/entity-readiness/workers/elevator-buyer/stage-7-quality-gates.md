# Stage 7 — Moisture, dockage and grade haircuts

**Verdict: Fully functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `elevatorMoistureDisposition`/`buyerDispositionForMoisture` | `src/farmbench/engine/elevator.ts:460-487` | source-verified |
| `gradeDiscountFromPriceCents` live rate | `src/farmbench/engine/market-sale-paths.ts` | source-verified |
| `inspectionDefectReveal` downgrade | `src/farmbench/engine/elevator.ts` | source-verified |
| Grain-handling profiles | `src/farmbench/catalog/data/grain-handling/receiving.json` | source-verified |

## Complete trace

- Severe moisture returns `ELEVATOR_REJECTED` with `manage_storage/dry_batch`; grade discounts/dockage are ticket lines; inspection can reveal a hidden defect that only downgrades.
- Gates read persisted lot fields, not caller labels.
- Live grade discount is the rate-based `gradeDiscountFromPriceCents`; the `elevator.ts` discount table is an advisory legacy lookup.

## §3 specific checks

- Wet/docked/defective grain is rejected or reduced in settled cash.
- Gates persist on the settlement and are observable before delivery.

## Findings raised here

- None beyond those in `findings-and-fixes.md`.
