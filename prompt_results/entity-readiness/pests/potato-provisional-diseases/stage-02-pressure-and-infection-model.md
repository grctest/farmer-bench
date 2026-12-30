# Stage 2 — Pressure and infection model

## Scope

Whether `pestDegreeDaysForDay`, `leafWetnessHours` and `diseaseInfectionPressure` produce a seeded,
bounded pressure for `potato_pvy`/`potato_blackleg` on potato, and whether that pressure reaches
persisted potato state.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Degree-day helper | PASS | `pestDegreeDaysForDay` (`pests.ts:882`) clamps tMin/tMax into [base, upper], returns `max(0, mean − base)`, throws on non-finite | source-verified |
| Leaf-wetness helper | PASS | `leafWetnessHours` (`pests.ts:910`): rain `min(24, precip×2.5)`, dew `min(10, max(0,12−tMin)/100 × humidity × 1.5)`, result `max(rain,dew)` clamped 0..24, neutral humidity fallback | source-verified |
| Infection-pressure formula | PASS | `diseaseInfectionPressure` (`pests.ts:1002`): `thermal × wetness × canopy × (0.6 + 0.4×inoculum)`, clamped 0..1; wetness `(L − threshold×0.5)/threshold`; default threshold 12 | source-verified |
| Seeded | PASS | `pestPressureComponents` (`agronomy.ts:915`) hashes `seed:fieldId:cropId` and advances via `advancePestPressure` (`pests.ts:87`); no Math.random | source-verified |
| Bounded | PASS | Basis points with `PEST_PRESSURE_CAP_BASIS_POINTS = 10_000`, daily accrual cap 2_500 (`pests.ts:19-21`); `pestDegreeDaysForDay`/`leafWetnessHours`/`diseaseInfectionPressure` all clamp | source-verified |
| Reaches persisted potato state for either provisional key | **FAIL** | `cropWeatherStress` (`crop-zones.ts:2000-2076`) selects `diseaseProfile` with `profileForCropState(..., {stage})` (no `includeProvisional`). On potato at `emergence` no non-provisional disease profile is susceptible → `diseaseProfile` undefined → `infectionPressure = 0`; at `vegetative`/`flowering` it resolves to `potato_late_blight`. Neither `potato_pvy` nor `potato_blackleg` can reach `cropStand.infectionPressure` | source-verified |
| Profile-aware daily pressure in agronomy | PARTIAL | `pestPressureComponents` (`agronomy.ts:1000-1030`) applies the chosen profile's guild/`susceptibleStages`/degree-day share, but the profile chosen in `agronomy.ts:1701`/`2227` is `potato_late_blight` (or none at emergence) | source-verified |

## Trace

- Tick → `agronomy.ts` → `cropWeatherStress` → `profileForCropState` → `diseaseInfectionPressure`
  → persisted `cropStand.infectionPressure` / `leafWetnessHours`.
- Tick → `agronomy.ts#fieldPestQuality` → `pestPressureComponents` → `advancePestPressure` →
  `pestWeatherGrowthFactor` (uses `leafWetnessHours`) → `selectedProfile`. For potato the
  selected profile is `potato_late_blight`.
- No `potato_pvy`/`potato_blackleg` profile object is ever passed to either helper from a
  production call site; `rg` confirms both keys are referenced only in `PEST_PROFILES`.

## Stage verdict

**Partially functional** — the math is correct and bounded for arbitrary input, but the entity has
no live pressure path into potato state. The only consequence is advisory text.
