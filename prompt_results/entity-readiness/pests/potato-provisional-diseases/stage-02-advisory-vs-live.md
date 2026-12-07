# Stage 3-4: advisory-only helpers and live settlement path

## Stage 3 - The advisory-only trap

**Verdict: the prompt's premise is partly stale; two helpers remain advisory.**

| Helper | Production callers (source) | Classification |
|---|---|---|
| `pestDegreeDayPressure` | `field-work-advisory.ts:232` (forecast), `observe-alerts.ts:1930` (next-day forecast alert) | advisory read, but **it has production callers** |
| `pestDailyGrowth` | none outside declaration (`pests.ts:1062`) | advisory-only |
| `pestLossBand` | `pestSettlementEconomics` (`pests.ts:730`) and `pestTreatmentDecision` (`:1003`) | settlement authority |
| `projectResistanceTrajectory` | none outside declaration (`pests.ts:1192`) | advisory-only / unused |
| `pestTreatmentDecision` | `pestObservationAlerts` (`pests.ts:684`), scout advice (`field-work-advisory.ts:176`), paid scout (`info-economy.ts:707`) | live decision surface |

Evidence: **source-verified** (grep of every symbol across `src/`).

The `lat.md/precision-agronomy.md` "Pest pressure" section states that only
`pestDegreeDayPressure` and `pestDailyGrowth` stay advisory and that
`pestLossBand` prices settlement. That matches the source except that
`projectResistanceTrajectory` is also unused. For PVY/blackleg the practical
conclusion is unchanged: none of these helpers settle a loss for these two
profiles, because profile selection excludes provisional entries.

## Stage 4 - Live settlement path

**Verdict: fail for PVY/blackleg.**

| Path | Symbol | Reaches PVY/blackleg? | Evidence |
|---|---|---|---|
| Daily pressure | `advancePestPressure` called at `agronomy.ts:924` inside `pestPressureComponents` | no: profile selected at `agronomy.ts:1029` / `:1606` without provisional | **source-verified** |
| Zone infection | `diseaseInfectionPressure` via `crop-zones.ts:1648` | no (late blight on potato) | **source-verified** |
| Harvest grade | potato branch `crop-completion-harvest.ts:980-1003` sets `diseasePressure = blightPressure` and `diseaseFactor = potatoBlightTimingAdjustment(...)` | no | **source-verified** |
| Persisted marker | `settledPestProfileId` written each Night from `settledProfile.id` (`agronomy.ts:2059-2072`) | never PVY/blackleg | **source-verified** |

`potatoBlightPressure`/`potatoBlightQuality` are the only potato disease
channels (`agronomy.ts:1485-1514`, `:1675-1677`). The source comment at
`pests.ts:437-441` explicitly says grade effects for these two diseases "need a
dedicated persisted pressure channel and are not claimed". The code matches
that comment; the gap is the absence of the channel, not a hidden contradiction.
