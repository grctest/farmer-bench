# Stage 3 - Night writer

Does the Night tick apply the loss once and regrade the lot, rather than emitting a `ROOT_FROST_EXPOSURE` notice alone?

## Verdict: Fully functional

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Night-only caller | `context.completedClock.phase === 'night'` | `src/farmbench/engine/agronomy.ts:2145-2153` | source-verified |
| Quantity shrinks | `quantity: Math.max(0, Math.round(lot.quantity * keep))` | `src/farmbench/engine/crop-quality.ts:517` | source-verified |
| Value shrinks | `valueCents: Math.max(0, Math.round(lot.valueCents * keep))` | `src/farmbench/engine/crop-quality.ts:518` | source-verified |
| Grade regraded | `regradedRootGrade(lot.grade, previousLoss + lossPct)` | `src/farmbench/engine/crop-quality.ts:519-526` | source-verified |
| Loss accumulates | `storageLossPct` clamped to 0.95 | `src/farmbench/engine/crop-quality.ts:527-530` | source-verified |
| Notice emitted with same fact | `ROOT_FROST_EXPOSURE` message carries loss % | `src/farmbench/engine/crop-quality.ts:505-514` | source-verified |
| Exactly once per night | one call per night pass over inventory | `src/farmbench/engine/agronomy.ts:2146-2152` | source-verified |

## Per-stage trace

- **Tool / schema:** no tool; Night system pass.
- **Registration / availability:** part of the standard agronomy system.
- **Handler:** `applyRootFrostExposure` (`crop-quality.ts:480-534`).
- **Engine mutation:** returns a new inventory array with shrunk, regraded lots; the caller assigns it back (`agronomy.ts:2151`).
- **Scheduler / Night caller:** agronomy Night branch only; no day/afternoon writer.
- **Persisted state / invariants:** quantity >= 0, value >= 0, cumulative `storageLossPct` <= 0.95.
- **Observation / alert:** notice pushed into `state.notices` (`agronomy.ts:2152,2196-2198`).
- **Ledger / NAV:** no ledger posting (it is a physical loss, not cash); NAV falls with the lot value.

## Notes

The notice is accompanied by a real mutation, so the suspected notice-only seam is genuinely resolved. The loss is idempotent per night because it is one pass, but a repeated night (each next night) compounds - which is intended.
