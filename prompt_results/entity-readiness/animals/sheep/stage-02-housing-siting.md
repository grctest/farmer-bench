# Stage 2 - Housing and siting: best and worst

**Verdict: Partially functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Housing cap | `HERD_HOUSING_CAPS.sheep = 80`, live in tick/welfare/husbandry/purchase | source-verified |
| Paddock rest | `src/farmbench/engine/housing.ts#establishPaddock`, `#extendPaddockRest`, `creditGrazedIntake`; rest consumed by grazing | source-verified |
| Overgrazing | pasture intake feeds `feedSufficiency` -> condition/gain | source-verified |
| Shear relief | `src/farmbench/engine/livestock-husbandry.ts#shearReliefActive` consumed by the tick (line 278) | source-verified |
| Pre-purchase siting brief | none found | source-verified absence |

## Findings

### SH-04 - No pre-purchase worst-siting disclosure (Medium)

The prompt records this as still open, and current source agrees: caps are enforced at purchase, but a proposed paddock's rest state, stocking pressure and heat exposure are not summarised before the agent commits cash. It can only learn after placing the flock.

- Fix: extend the housing/pasture guide read with a dry-run for a requested paddock: headroom, days of rest, current THI band and flystrike risk.
- Positive regression: requesting a just-grazed paddock in a hot spell shows `restDays: 0` and high strike risk before purchase.
- Negative regression: a rested paddock in moderate weather shows no warning.
