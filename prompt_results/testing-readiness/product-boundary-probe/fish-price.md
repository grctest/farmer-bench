# Fish price — product-boundary probe

审计路径 2: no engine fallback may be reintroduced for a catalog-governed price.

## Intent (lat.md)

`lat.md/v6-remediation.md#Fish price catalog authority` states the catalog is now the single authority and the engine fallback is never used in a normal run. `lat.md/agent-readiness.md#Final remediation pass (current implemented state)` previously listed fish price as an open external-data item. `lat.md/design-decisions.md#Evidence over claims` requires evidence, not plausible numbers.

## Current source

- `src/farmbench/engine/animal-enterprises.ts:57` — `FISH_CENTS_PER_LB = 500` (fallback constant).
- `src/farmbench/engine/animal-enterprises.ts:73-99` — `fishProvisionalPrice()` resolves the `fish-cents-per-lb` provisional row by `constantId`, parses it, accepts only a finite price > 0, and returns `{ source: 'catalog' }` on success; otherwise the fallback is tagged `source: 'provisional'`.
- Call sites `:838,1016,1028` use `fishProvisionalPrice().centsPerLb`. No caller parameter feeds the price.
- `src/farmbench/catalog/provisional.ts` / `source-register.ts` / `validity/calibration.ts` register the constant with a `fish-price-band`.
- `lat.md/v6-remediation.md:21-23` documents the catalog authority and the tagged fallback.

## Observed state / rejection codes / score effect

- **runtime-probed:** `fishProvisionalPrice()` returned `{ centsPerLb: 500, source: 'catalog' }` on a seed-1 run — the catalog row wins; no caller can override it.
- **source-verified:** the fallback at `:95-99` is reached only for an invalid/missing catalog row and is tagged `provisional`; it is not a silent default.
- **Rejection codes:** none specific to price authority; an invalid catalog row yields a `source: 'provisional'` result rather than a hard rejection, which the docs disclose.
- **Score effect:** revenue uses the catalog price; no caller-supplied price enters NAV.
- **Now fixed:** `agent-readiness.md:35,47,79` now say "fish price resolves from the catalog" and no longer list it as open. Prior F-2 resolved.

## Verdict

**PASS.** Catalog authority is live and the fallback stays tagged; the prior doc contradiction is resolved.

## Fix (proposal only)

None required. Do not reintroduce an engine fallback for a catalog-governed price; if the catalog value is still a provisional estimate, keep saying so precisely rather than calling the price "open".

**Evidence:** runtime-probed + source-verified.
