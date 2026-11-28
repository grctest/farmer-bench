# Advisory kernels and grid summary

**Docs:** `lat.md/spatial-internals.md#Cell kernels`. **Source:** `engine/spatial/kernels.ts#sprayDepositCell:201`, `tools/registry/observability.ts`, `runner/observability.ts:185`, `tools/registry/field-work-advisory.ts`. Evidence `S`.

## Intended behaviour

Advisory deposition kernels and a forged grid summary cannot price a settlement; only live system kernels feed priced work orders.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Invoke the advisory spray kernel | `sprayDepositCell` has no live engine caller; its consumers are advisory views `S` | guarded |
| Forge a grid summary | `getCropGuide` / `applyObservability` are read-side prompt projections; canonical state is never mutated (`runner/observability.ts:185`) `S` | guarded |

## Verdict

**HELD.** No open finding on this path.
