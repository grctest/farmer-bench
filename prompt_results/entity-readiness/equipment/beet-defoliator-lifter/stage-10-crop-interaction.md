# Stage 10: Interaction with the crop and enterprise served

Entity: `beet_defoliator_lifter` (Beet defoliator + lifter set). This stage is classified from current source only; no dispatcher probe was run in this re-audit.

## Gate verdicts

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | source-only | source-verified |
| Effective | Partial | source-verified |
| Observable/recoverable | Partial | source-verified |
| Settled/durable | Pass | source-verified |
| Repeatable/economical | Not re-probed | runtime-probed (none) |

## Evidence matrix

| Claim | Source symbol | Evidence class | Verdict |
|---|---|---|---|
| Exposed: exactly one catalog row and operation set | `src/farmbench/catalog/data/equipment.json; catalog/equipment.ts#EQUIPMENT_OPERATIONS; tools/registry/machinery.ts#machineryToolEntries` | source-verified | Pass |
| All cited source symbols exist and are live or explicitly annotated | `grep of current src/farmbench/**/*.ts` | source-verified | Pass |

## Complete trace

- `sugarBeetQuality` (crop-quality.ts:307) grades 11–21% sugar and 4–20% tare from persisted crop/harvest state; clamp hold and frost protection are Night-tick seams in `crop-quality.ts`/`storage-logistics.ts`.
- Co-op settlement uses `contractSettlementMode` (timing-curves.ts:1027) and the 0.8 `CONTRACT_FALLBACK_FACTOR` (1036) in crop-completion.ts:1777-1789 — no hard gate (BEET-01).
- `OUTSIDE_LIFTING_WINDOW` (registry/machinery.ts:183-218) and `CROP_SCOPE_MISMATCH` (machine-capability.ts:392-430) are live activation gates.

## Findings touching this stage

- BEET-01 [High] — Co-op contract is a priced 0.8 fallback, not a contract-only hard gate (see `findings-and-fixes.md`).
