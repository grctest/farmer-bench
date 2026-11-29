# Stage 2 — Release action and cost (`lacewing`)

**Gate: pass with gaps BEN-02 (High), BEN-09 (Low).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Public tool and charge/cap/record | `field-work.ts#release_beneficials` (1339–1391), `beneficials.ts#releaseBeneficials` (119–206) | source-verified |
| Engine accepts `options.lotId` | `beneficials.ts:105–111, 145–156` | source-verified |
| Tool forwards no `lotId`; schema omits it | `field-work.ts:1348–1364`, `input-schema-fallbacks.json#tools["release_beneficials"]` | source-verified |
| No `beneficial:*` catalog product | grep of `catalog/data/products/**` | source-verified |
| Description promises release id not returned | `field-work.ts:1346–1347` vs result (1373–1385) | source-verified |

## Complete trace

The engine charges `round(acres × 2200)`, enforces the active cap, writes a dated 35-day release, consumes an optional lot and returns `releaseId`/`costCents`. **BEN-02 [High]:** the tool calls `releaseBeneficials` with no `options`, the generated closed schema admits only field/beneficial ids, and no `beneficial:lacewing` product exists in the catalog — so the persisted lot path and its `INSUFFICIENT_INVENTORY` rejection are unreachable to an agent; releases are cash-only. **BEN-09 [Low]:** the description says "Returns cost, release id and damage factor", but result data returns only `costCents` and `suppression` — no `releaseId`. See `findings-and-fixes.md`. Evidence: source-verified; runtime not probed.
