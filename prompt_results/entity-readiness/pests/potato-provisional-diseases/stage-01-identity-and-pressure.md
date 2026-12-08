# Stage 1-2: identity/profile and pressure/infection model

## Stage 1 - Identity and profile

**Verdict: partial (exposed, but never authoritative).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed (registry/profile) | pass | `PEST_PROFILES` entries at `src/farmbench/engine/pests.ts:442-456` (`potato_pvy`) and `:457-472` (`potato_blackleg`); both `provisional: true`, `cropIds: ['potato']`, values match the prompt (420/360 DD, 3,800/3,200¢, 0.55/0.5 efficacy, 0.3/0.28 max loss). **source-verified** |
| Separate resolution | pass | Distinct record keys; `PEST_PROFILES[id]` resolves each separately. **source-verified** |
| Deterministic first match | partial | `profileForCropState` iterates `Object.values(PEST_PROFILES)` in insertion order and keeps a candidate only on strictly greater pressure (`pests.ts:537-558`). `potato_late_blight` is declared at `:422-436`, before both provisional entries. **source-verified** |
| Shadowed by late blight | partial | Settlement calls omit `includeProvisional`, so both are skipped (`pests.ts:544-546`). The advisory scout calls `pestProfileForCrop` with `includeProvisional: true` (`field-work-advisory.ts:97-113`), so at `emergence` (outside late blight's `susceptibleStages`) PVY/blackleg can win the tie; at `vegetative` late blight wins on insertion order. The prompt's "always shadowed" is therefore stage-dependent, not absolute. **source-verified** |

The prompt cites a source comment at `pests.ts:184-188`; the current comment
explaining the provisional potato profiles is at `pests.ts:437-441`. That is a
stale reference, recorded as a Low finding.

## Stage 2 - Pressure and infection model

**Verdict: source math bounded, but unreachable for these profiles.**

| Gate | Verdict | Evidence |
|---|---|---|
| Seeded/bounded | pass | `pestDegreeDaysForDay` (`pests.ts:749-771`) is a pure deterministic function of temperatures; `leafWetnessHours` (`:777-802`) implements rain `min(24, precip*2.5)` and dew `min(10, max(0,12-tMin)/100*humidity*1.5)` exactly as the prompt states. `diseaseInfectionPressure` (`:869-902`) returns `thermal * wetness * canopy * (0.6 + 0.4*inoculum)` clamped to 0..1. **source-verified** |
| Wetness threshold | pass | `wetThreshold = profile.leafWetnessThresholdHours ?? 12` (`pests.ts:891`); PVY has no threshold (default 12), blackleg 14. The wetness term is `clamp((wetHours - threshold*0.5)/threshold)`, a half-threshold onset rather than the prompt's simplified "default threshold 12". **source-verified** |
| Reachable for PVY/blackleg | fail | The state-persisting `diseaseInfectionPressure` caller is `crop-zones.ts#cropWeatherStress` (`crop-zones.ts:1645-1658`), which selects its profile through `profileForCropState(...)` without `includeProvisional` (`:1629-1638`). On potato that resolves to `potato_late_blight` during `vegetative`/`flowering`/`grain_fill` and to **no disease profile** at `emergence` (late blight is stage-gated out and the provisional profiles are excluded), so PVY/blackleg are never selected. `pestDegreeDayPressure` (`pests.ts:905-923`) also calls `diseaseInfectionPressure`, but only from advisory/forecast surfaces. **source-verified** |

Trace: profile -> `pestDegreeDaysForDay` / `leafWetnessHours` ->
`diseaseInfectionPressure` -> `cropWeatherStress` -> `withStandTelemetry`
(`crop-zones.ts:1534-1545`) -> `stand.infectionPressure`. The final hop never
starts from a PVY/blackleg profile.
