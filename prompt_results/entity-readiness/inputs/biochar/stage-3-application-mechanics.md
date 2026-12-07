# Stage 3 — Application mechanics

Goal: `applySoilAmendment` applies biochar with uptake 1.07 and water +0.12, changing real persisted state rather than emitting a notice.

## Evidence matrix

| Item | Symbol (file:line) | Evidence |
|---|---|---|
| Public tool/schema | `apply_soil_amendment` (`registry/soil-amendments.ts:21-45`); generated schema via `tools/registry.ts:598-638` | source-verified |
| Uptake 1.07 | `soil-amendments.ts:42` (`uptakeFactor: 1.07`) | source-verified |
| Water uplift 0.12 | `soil-amendments.ts:43` (`waterHoldingUplift: 0.12`) | source-verified |
| Handler mutation | `soil-amendments.ts:354-375` appends record, posts ledger, updates cash/inventory | source-verified |
| Ledger post | `soil-amendments.ts:318-353` debit `fertilizer`, credit `cash` (or inventory+penalty) | source-verified |
| Window gate | `soil-amendments.ts:108-111` `amendmentApplicationInWindow`; enforced `:235-237` `OUT_OF_WINDOW` | source-verified |
| Record cap | `soil-amendments.ts:71` `MAX_AMENDMENTS_PER_FIELD = 6`; check `:247-249` | source-verified |
| Idempotency | `soil-amendments.ts:253-262` same amendment + same clock stamp → `ok`, cost 0, no record | source-verified |
| Over-application penalty | `soil-amendments.ts:215-218`, `:263-275` | source-verified |
| Cash gate | `soil-amendments.ts:296-300` `INSUFFICIENT_FUNDS` | source-verified |
| Persisted record | `src/farmbench/engine/state/field-state.ts:336-343` `AmendmentRecord` | source-verified |
| Authored duration survives cap | `soil-amendments.ts:179-197` `amendmentDurationDays`/`amendmentEndOrdinal`; `:301-317` | source-verified |
| Invariant validates record | `src/farmbench/engine/state/invariants-extra.ts:469-484` (cap, id, day bounds, `untilDay <= 730`) | source-verified |

## Trace

- Registration: single entry, `domain: field_work`, `phase: M/A/E`, no availability predicate (`registry/soil-amendments.ts:20-24`). Reachable in the working phases.
- Dispatcher → handler → engine mutation → ledger; the field record is persisted on `field.amendments`.
- No scheduler/Night caller is needed for the synchronous action; effect is read later by agronomy (stage 5).
- Units: charge is `acres × catalogCentsPerAcre` (integer via `Math.round`, `soil-amendments.ts:276-278`); the record is per-acre, not a caller rate.

## Assessment

Application changes persisted state and posts once. Caller cannot forge the rate or price. The window gate is present in current source (the prompt's "F-03 no window gate" no longer reproduces). Stage verdict: **fully functional** (subject to stage-2 inventory disconnect).
