# Stage 3 - Compaction debit

Do `compactionUplift` and the implement's stamped weight add persistent compaction on the wet pass, rather than a notice that expires?

## Verdict: Partially functional

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Bounded uplift model | weight + pressure + wet base, capped 0.25, lane halves | `src/farmbench/engine/soil-grading.ts:97-123` | source-verified |
| Live WFPS preferred | `waterFilledPoreSpace ?? saturation` | `src/farmbench/engine/soil-grading.ts:107` | source-verified |
| Till persists compaction | `compaction: compacted` written to field | `src/farmbench/engine/crop-operations.ts:1835-1837,1905` | source-verified |
| Plant persists compaction | `compaction: compacted` written at planting | `src/farmbench/engine/crop-completion.ts:1187-1210,1238` | source-verified |
| Stamped weight honoured | fitted implement `configure.implementWeightKg` wins | `src/farmbench/engine/crop-completion.ts:1173-1186` | source-verified |
| Till uplift uses live WFPS | **No** - passes only `saturation` | `src/farmbench/engine/crop-operations.ts:1715-1718` | source-verified |
| Plant uplift uses live WFPS | **No** - passes only `saturation` | `src/farmbench/engine/crop-completion.ts:1187-1204` | source-verified |

## Per-stage trace

- **Tool / schema:** compaction is a side effect of `till` and `plant` work orders, not a standalone tool.
- **Registration / availability:** uses existing field-work verbs; nothing new to register.
- **Handler:** `applyFieldOperationCompletion` (`crop-operations.ts`) for till; `applyPlantCompletion` (`crop-completion.ts`) for planting.
- **Engine mutation:** both handlers compute `compactionUplift` and write the bounded sum (plus a flat `+0.15` when `saturation > 0.85`) into `field.compaction`; till also writes `field.deepCompaction` and `field.rootingDepthCm`.
- **Scheduler / Night caller:** no separate Night writer for the debit; the debit is synchronous at work-order completion. The agronomy Night pass only *relieves* (`agronomy.ts:1521-1531`).
- **Persisted state / invariants:** `field.compaction` is clamped to <=1 at write; `deepCompaction` clamped to <=1.
- **Observation / alert:** disclosed via `get_field_status` (`compaction`) and `deepCompactionCarryoverAlerts`.
- **Ledger / NAV:** no direct ledger entry; reaches NAV through yield and the environmental quality bucket.

## Notes

The debit is persistent (not a notice) and honours stamped weight, so the core claim holds. The gap is input fidelity: the wetness term is the static `soil.saturation` fraction rather than the live dynamic water-filled pore space that the same engine already computes elsewhere (`waterFilledPoreSpace` in `soil.ts`, used at harvest settlement `crop-completion-harvest.ts:731`). See finding WTC-01.
