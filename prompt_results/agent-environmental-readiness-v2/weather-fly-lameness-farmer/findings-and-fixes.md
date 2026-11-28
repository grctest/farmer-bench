# Findings and fixes — weather-fly-lameness farmer (re-run)

Severity-ranked, current source at commit `b22a8a34`. Claims are `source-verified` by direct read; the committed counterfactual is additionally `committed-artifact`. **No runtime probe re-executed**; no live model provider invoked.

## Open findings (4)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F1 | **HIGH** | `dip_footbath` silently opts a herd into the full parasite programme and can increase total penalties | `source-verified` | `tools/registry/animal-care.ts:1638-1650`; `engine/livestock-husbandry.ts:141-148,384-415,783-842` |
| F2 | **MEDIUM** | Unmanaged fly-strike worst case is sheep-only | `source-verified` | `livestock-husbandry.ts:416` |
| F3 | **MEDIUM** | Barn hygiene does not feed lameness (nor kills) | `source-verified` | `engine/predation.ts:554-589,718`; `livestock-husbandry.ts:822-836`; `livestock-tick.ts:906` |
| F4 | **MEDIUM** | No lameness/footbath risk in observation | `source-verified` | `engine/observe.ts:907-944`; `observe-views.ts:2263-2275` |

### F1 — HIGH — footbath opts into the full parasite programme

`recordFootbath` (`livestock-husbandry.ts:141-148`) creates `herd.parasiteProgramme` containing only the footbath stamp. `herdDiscipline` then takes the `programme !== undefined` branch (`:384-415`) instead of the lenient `else if (sheepFlySeason)` branch, so a beef/dairy herd that had zero fly/FEC penalties now takes `no FEC-driven drench plan` (+0.15, `:797-800`) and `fly control not set` (+0.2 when hot, `:806-817`). The mitigation can **increase** total penalty.
**Fix:** evaluate each penalty independently of programme existence (read FEC, fly and footbath handles from their own stamps), or have `recordFootbath` write a dedicated `footbath` seam read by `footbathOrdinalFor` without creating `parasiteProgramme`.

### F2 — MEDIUM — fly-strike automatically live only for sheep

`herdDiscipline:416` gates the unmanaged worst-case branch on `sheepFlySeason`; non-sheep ruminants in fly season with no programme take no strike penalty, contradicting `lat.md/livestock-systems.md` ("fly strike begins at 27 °C, never opt-in").
**Fix:** widen to all ruminants, keep species-specific strike/mortality bands, preserve the `manage_livestock action=fly_control` enabling notice (`:441`).

### F3 — MEDIUM — hygiene does not reduce lameness

`checkBarnHygiene` (`predation.ts:554-589`) writes bedding/pest state that reaches only `predationIntroductionMultiplier` (disease, `livestock-tick.ts:906`). `programmePenalties` lameness (`:822-836`) never reads it; `predationRisk` (`:364-421`) reads controls/guardians/disposal/carcasses but not bedding.
**Fix:** include a bounded hygiene factor from `beddingConditionPct` in the wet-month footbath term, or document disease-only hygiene in `lat.md/community-welfare.md#Housing and pasture`.

### F4 — MEDIUM — no lameness / footbath risk in observation

Only `flyRiskBand` is published (`observe.ts:932`, `observe-views.ts:2273`); no `lamenessRiskBand` or `footbathDue` exists (grep: zero matches). Penalties land without an early signal.
**Fix:** add both fields to `projectHerdBlocks` using `weather.precipMm > 3` and `footbathOrdinalFor`.

## Previously reported, now fixed

| Prior finding | Current status | Evidence |
|---|---|---|
| `SHEAR_HEAT_RELIEF_MONTHS` dead — LOW | **RESOLVED.** Read at `animal-care.ts:735` for `heatRelief` labelling. | `source-verified` |
| `bcsTrend` not observed — LOW | **RESOLVED.** Published at `foundation.ts:342`, `animal-care.ts:776`. | `source-verified` |
| No committed husbandry counterfactual | **RESOLVED.** Lens `weather-fly-lameness-farmer` at `lifecycle-drivers-environmental.ts:838`, present in committed reference. | `committed-artifact` + `source-verified` |

## Working mechanics (no fix needed)

`programmePenalties` live via `herdDiscipline` in the nightly tick (`livestock-tick.ts:722`); hot/wet gates from real weather (`livestock-husbandry.ts:409,434,822`); genuine shear relief and strike bands (`:224-233,813-820`); `SHEAR_HEAT_RECOVERY_SHARE` live (`:1600`); paid `checkBarnHygiene` mutation with enabling tool (`predation.ts:554`; `registry/predation.ts:131`); condition divergence through `conditionDrift` (`livestock.ts:294`); schema args for husbandry tools merged by `input-schema-fallbacks.ts#fallbackArgKeysFor:881-896`.
