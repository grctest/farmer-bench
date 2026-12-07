# Stage 4 - Caller marks

Does `deriveIdentityRecord` rebuild identity from state, ignoring caller-supplied flags?

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Builder | `src/farmbench/tools/registry/markets-specialty.ts:258-360` | source-verified |
| Seed chain | `seedChainForLot` (`:216-256`) from work orders, seed lot, field | source-verified |
| Cleanout | from `hygieneFor(state)` and storage bin prep (`:268-298`, `:313-320`) | source-verified |
| Isolation | persisted field/lot record (`:299-301`, `:334-339`) | source-verified |
| Off-type | seed-lot purity (`:306`, `:346-348`) | source-verified |
| Refuge | seed-lot identity + field acres (`:307`, `:349-358`) | source-verified |
| Audit | `stewardshipAudit` from persisted trait/audit state (`:302-305`) | source-verified |
| Variety | persisted lot/field variety, else seed product id (`:308-312`) | source-verified |
| Ignored at settlement | `passedSpec`, `ipPremiumCentsPerBu`, cleanout hours, `offTypePct`, `isolationDistanceM`, `grade`, `variety`, `varietyApproved` (`markets-specialty.ts:1358-1372`) | source-verified |
| Exception | caller `contaminated` relabels grade (`:1265-1268`, F39-04) | source-verified |

## Trace

No caller-supplied identity value is read by `deriveIdentityRecord`. The settlement handler separately builds the ignored-args list and echoes every identity mark the caller passed. The only caller mark that reaches settlement output is `contaminated`, which can only lower the grade label.

## Result

Functional, with one downward-only exception (F39-04).
