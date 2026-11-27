# FarmBench individual-entity audit — `flower_seed_and_plugs`

**Entity.** Flower seed/plug SKUs as priced inventory that becomes a `cut_flowers` or `sunflower_flowers` stand. Scope excludes other enterprises except where planting needs a seed lot, planter and field.

**Bottom line (source-verified).** The prompt's absence premise is partly stale: `seed-cut_flowers` / `seed-sunflower_flowers`, both crop ids, crop definitions and population bands all exist and resolve (45,000 / 18,000 seeds/ac), and the planting-identity gate prevents cross-crop aliasing. Genuine gaps: no plug SKU, no flower variety rows, and population does not reach `createCropStand`.

## Persona / evidence policy
- Fixed seed **1001**; ruleset `standard`; opening canonical; horizon 365 days / 1 crop year, second-season analysis only.
- Source-first; non-test `lat.md/*.md`, `README.md`, `CHANGELOG.md` read. No `bun test`, check chain, provider or dispatcher probe.
- Labels: source-verified / committed-artifact / runtime-probed (none) / historical.

## Verdicts
- **Overall: Partially functional.**
- **Technical support: source-supported** for ordering, lot identity, expense and budget basis.
- **Economic results: not verifiable (source-only).**

## Stage index
| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity and catalog | stage-01 | seed SKUs/crops exist; plug and varieties absent |
| 2 Populations and rates | stage-02 | real populations; no stand consumer |
| 3 Ordering/quote/lead | stage-03 | source-derived pricing live |
| 4 Inventory/delivery/lot | stage-04 | one lot, crop identity, rollback |
| 5 Planting identity | stage-05 | no cross-crop alias |
| 6 Seed expense/budget | stage-06 | bunch basis preserved |
| 7 Saved seed/relicensing | stage-07 | generic licence gate live |
| 8 Observation/enabling | stage-08 | ordering disclosed; variety/population not |
| 9 Failure and recovery | stage-09 | specific non-destructive codes |
| 10 Profit/invariants | stage-10 | technical only; economics unverified |

Also: findings-and-fixes.md, verification.md.
