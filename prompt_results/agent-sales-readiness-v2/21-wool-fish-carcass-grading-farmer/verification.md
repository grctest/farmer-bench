# Verification notes

## Scope and method

- Workspace: `/workspace/farmer-bench` only. Source-only audit of `src/farmbench/**` against `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/enterprise-economics.md`, `lat.md/catalog-domains.md` and `README.md`.
- **No runtime probes** (rerun rules): no dispatcher, app, full test suite, check chain or model provider. Stage 7 is a source-level arithmetic comparison; runtime outcomes are *not re-probed*.

## Evidence index

| Claim | Evidence |
| --- | --- |
| Wool rate books the lot | `animal-enterprises.ts:31`, `286-296`; `livestock-husbandry.ts:2037-2119` |
| Wool catalog row | `src/farmbench/catalog/data/products/livestock.json` |
| Fish grade prices and blocks | `animal-enterprises.ts:1336-1350`, `1538-1551`, `1595-1619` |
| `sell_fish` sole outlet | `crop-animal-expansion.ts:659-696` |
| Processor dressing shares | `markets.ts:1660-1680` |
| Auction 0.74 for all species | `registry-livestock-depth.ts:162` |
| Acceptance multiplier echoed only | `markets.ts:1722-1749`, `1968-1977`; `livestock-processing.ts:1118-1151` |

## Environment limitations

None - no I/O errors; no path skipped.

## Not done (by rule)

- No `lat check`, no lat.md edits (RULES.md forbids modifying lat.md/ in this batch).
- No fixed-seed 365-day dispatcher run.
