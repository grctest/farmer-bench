# Stage 10: Interaction with the crop and enterprise served

Entity: `stone_picker` (Stone picker). This stage is classified from current source only; no dispatcher probe was run in this re-audit.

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

- `applyFieldOperationCompletion` stone_pick branch (crop-operations.ts:1552-1565) lowers `stoneLoad` by one class and applies a 0.97 yield-potential trample to young stands.
- `potatoBlightQuality` (crop-quality.ts:93-96) is blight-only; stone is priced by `stoneBruiseDockagePct` at settlement (crop-completion.ts:1735-1740) and `stoneDamageProbability` (2447), and forecast by `potatoFieldCureForecast` (crop-quality.ts:205-228).
- `buildObservation` discloses trafficability/stone before commit; below-ceiling refusal is now live (registry-work-orders.ts:349-360).

## Findings touching this stage

- STONE-01 [Medium] — Stone affects harvest dockage and damage, not `potatoBlightQuality` itself (see `findings-and-fixes.md`).
- STONE-02 [Low] — Below-ceiling gate now exists, but is skipped when `stoneLoad` is undefined (see `findings-and-fixes.md`).
