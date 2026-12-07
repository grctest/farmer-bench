# Stage 2 - Grade routing

Is a cull grade stamped onto the lot by the harvest/cut path, so a caller cannot re-label it at sale
time?

## Gate verdict

**Fully functional.** The grade is persisted and caller grade labels are ignored.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Ladder | florist_a/b/c, cull | `src/farmbench/engine/flower-contract.ts:33-38` | source-verified |
| Persisted grade | stamped -> snapshot -> `cull` floor | `src/farmbench/engine/flower-quality.ts:240-255` | source-verified |
| Effective grade | raw `lot.grade` after mycotoxin gate | `src/farmbench/tools/registry/market-channels.ts:126-150` | source-verified |
| Caller grade | echoed as ignored | `market-channels.ts:855-865` | source-verified |
| Acceptance | cull only at a cull channel | `src/farmbench/engine/direct-channels.ts:63-73`; `market-channels.ts:615-627` | source-verified |
| Re-check | selected lot re-checked | `market-channels.ts:715-738` | source-verified |

## What works

- A caller cannot upgrade a cull bunch; an unknown grade floors to cull for the disposal check.

## What is broken

- The two grade resolvers disagree for snapshot-only grades (see 59 F59-03); for cull the floor keeps
  the boundary safe.

## Fix

Use `persistedFlowerSaleGrade` everywhere for flower lots.
