# Stage 4 — Shearing (weather–fly–lameness)

## Intent

`lat.md/livestock-systems.md` intends shearing to deliver genuine heat and fly relief, with `shearReliefActive`, `SHEAR_HEAT_RECOVERY_SHARE` and a seasonal month band all live.

## Verified implementation

- `SHEAR_HEAT_RECOVERY_SHARE = 0.5` (`livestock-husbandry.ts:1600`) is applied in the heat-intake recovery curve at `:224-233`, so a shorn sheep recovers half the heat-intake loss. `source-verified`.
- `shearReliefActive` (`:1616-1626`) checks the persisted `care.lastShearYearIndex/lastShearDay` against a 120-day relief window (`SHEAR_RELIEF_DAYS = 1597`), sheep-gated. `source-verified`.
- It reaches `programmePenalties` as `shornSheep` (`:411,436`) and eases the fly penalty (`:813-820`). `source-verified`.
- `SHEAR_HEAT_RELIEF_MONTHS = [6,7,8]` (`:1594`) is **no longer dead**: `animal-care.ts:735` labels shear results with `heatRelief: SHEAR_HEAT_RELIEF_MONTHS.includes(seasonalMonth(...))`. `source-verified`.

## Verdict

**Works.** The prior "dead month band" finding is resolved. Relief mutates next-tick health/mortality through real persisted seams, not a notice.

## Note

Relief remains sheep-gated by design (`shearReliefActive:1620` and `programmePenalties:813`); the audit scope does not ask to widen it to cattle.
