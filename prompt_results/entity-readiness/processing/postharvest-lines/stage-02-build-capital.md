# Stage 2 - Build and capital

`buildPostharvestLine` charges line-specific capital, guards a repeat build, and adds a NAV-bearing structure; failures leave state untouched.

## Evidence matrix

| Gate | Symbol | Evidence | Result |
|---|---|---|---|
| Exposed | `build_postharvest_line` | `src/farmbench/tools/registry/crop-animal-expansion.ts:72-100` | Pass |
| Executed | `buildPostharvestLine` | `src/farmbench/engine/postharvest.ts:356-430` | Pass |
| Idempotence | `ALREADY_INSTALLED` | `postharvest.ts:364-366` | Pass |
| Cap | `RECORD_CAP_EXCEEDED` | `postharvest.ts:367-369` | Pass |
| Funds | `INSUFFICIENT_FUNDS` | `postharvest.ts:370-372` | Pass |
| NAV | structure `resaleValueCents` | `postharvest.ts:408-418` | Pass |

## Trace

- On success the ledger debits `equipment` and credits `cash` by `profile.capitalCents` and appends a structure with `capacity: capacityKgPerDay` and `resaleValueCents: capitalCents` (`postharvest.ts:380-418`).
- The repeat-build guard precedes the ledger posting (`postharvest.ts:364-369`).
- NAV counts the structure via `computeNav`'s `structures` bucket (`src/farmbench/engine/scoring.ts:565-590`).

## Verdict

Fully functional.
