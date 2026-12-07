# Verification record — livestock heat load

## Method

Static verification by reading `lat.md` design docs and the cited source symbols. No shell or code execution was available in this session, so no seeded 365-day run or test suite was executed. Claims are traceable to inspected file/line locations; runtime magnitudes are inferred from the code.

## Docs read

- `lat.md/livestock-systems.md` (nutrition, thermal, husbandry context)
- `lat.md/nutrient-herd-detail.md` (body condition, reserves and mortality)
- `lat.md/weather.md` (daily weather, forecasts, work windows)
- `lat.md/environmental-systems.md` (shelter/worker-safety context)
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` (tool grouping and fallbacks)
- `prompts/environmental-prompts/README.md`

## Claims checked

| Claim | Method | Status |
|---|---|---|
| `HEAT_BANDS` single band table | `livestock-ration.ts:844-851` | Verified |
| `heatIntakeFactor` slides 32→38 °C, humidity uplift | `livestock-ration.ts:925-981` | Verified |
| `thermalBandsForDay` returns mortality/health bands | `livestock-ration.ts:1110-1156` | Verified |
| Tick calls bands and mitigation | `livestock-tick.ts:236-260` | Verified |
| `mitigateThermalLoad` splits heat/cold legs | `livestock-ration.ts:1065-1094` | Verified |
| `shelterThermalRelief` maps seam to factors | `livestock-ration.ts:1173-1212` | Verified |
| Discipline seeds gain/yield with heat factor | `livestock-husbandry.ts:224-286` | Verified |
| `thermalFactor` divide/multiply cancellation | `livestock-tick.ts:872-901` | Verified by inspection |
| Unmanaged-layer double penalty | `livestock-husbandry.ts:276-277` + `livestock-tick.ts:836-839` | Verified by inspection |
| Sync-AI passes tMax into conception | `advanced-reproduction.ts:274-284`; `livestock-genetics.ts:914-921` | Verified (dead-path claim not reproduced) |
| Gestation loss receives tMax/rh | `livestock-tick.ts:787-793`; `livestock-breeding.ts:366-382` | Verified |
| `get_herd_status` weather regime-aware | `observe-views.ts:2870` (`weatherForStateRead`) | Verified at primary view |

## Not verified (residual uncertainty)

- Magnitude of profit difference between mitigated and unmitigated herds under one seed (requires a run).
- Whether notice truncation actually occurs in a busy year (array/priority behavior not observed).
- Whether any breed tool path omits `tMaxC` (only the synchronised-AI path was confirmed).
- Whether the `thermalFactor` cancellation is compensated elsewhere (e.g. `discipline.gainMultiplier` already includes the same relief); the divergence is certain, the net sign depends on inputs.
