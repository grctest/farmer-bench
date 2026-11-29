# Findings and fixes — weather-fly-lameness farmer (re-run against current source)

Severity-ranked against working tree `b170effb`. Every claim is `source-verified` by direct read unless additionally labeled `runtime-probed` or `committed-artifact`. **A finding is listed as open only if it still reproduces against current source; resolved items are moved to the table at the bottom.**

**Verdict:** Husbandry penalties and shear relief are live, but a footbath can silently opt a herd into the full parasite programme, unmanaged fly-strike is sheep-only, hygiene does not touch lameness, and no lameness risk is observed. 4 open findings (1 high, 3 medium); three prior items resolved.

## Open findings (4)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F1 | **HIGH** | `dip_footbath` silently opts a herd into the full parasite programme and can increase penalties | [source-verified] | `engine/livestock-husbandry.ts:141-148,384-443,783-848; tools/registry/animal-care.ts` |
| F2 | **MEDIUM** | Unmanaged fly-strike worst case is sheep-only | [source-verified] | `engine/livestock-husbandry.ts:252-253,416-443; lat.md/livestock-systems.md#Welfare and husbandry` |
| F3 | **MEDIUM** | Barn hygiene does not reduce lameness (nor predation kills) | [source-verified] | `engine/predation.ts:364-422,554-589; engine/livestock-husbandry.ts:822-836; engine/livestock-tick.ts:906` |
| F4 | **MEDIUM** | No lameness/footbath risk in observation | [source-verified] | `engine/observe.ts:970; engine/observe-views.ts:2004; engine/livestock-husbandry.ts:118` |

### F1 — HIGH — `dip_footbath` silently opts a herd into the full parasite programme and can increase penalties

`recordFootbath` (`:141-148`) creates `herd.parasiteProgramme` containing only the footbath stamp. `herdDiscipline` then takes the `programme !== undefined` branch (`:384-415`) instead of the lenient unmanaged path, so a beef/dairy herd with no FEC and no fly control now takes `no FEC-driven drench plan` (+0.15, `:797-800`) and `fly control not set` (+0.2, `:806-817`). The mitigation can increase total penalty — the opposite of the agent's intent.

**Fix:** Evaluate each penalty from its own stamp, or have `recordFootbath` write a dedicated `footbath` seam read by `footbathOrdinalFor` without creating `parasiteProgramme`.

### F2 — MEDIUM — Unmanaged fly-strike worst case is sheep-only

`sheepFlySeason = herd.speciesId === 'sheep' && isFlySeason(weather.tMaxC)` (`:252-253`) gates the unmanaged worst-case branch (`:416-443`). Non-sheep ruminants in fly season with no programme take the legacy quiet path, contradicting the design intent that fly strike begins in hot months without opt-in (the programme branch does charge 0.2 to non-sheep at `:814`).

**Fix:** Widen the unmanaged branch to all ruminants with species-specific strike/mortality bands, preserving the `manage_livestock action=fly_control` notice (`:441`).

### F3 — MEDIUM — Barn hygiene does not reduce lameness (nor predation kills)

`checkBarnHygiene` (`:554-589`) writes bedding/pest state that reaches only `predationIntroductionMultiplier` (disease, `livestock-tick.ts:906`). `programmePenalties` lameness (`:822-836`) reads the footbath stamp, not bedding; `predationRisk` (`:364-422`) reads controls, guardians, disposal and carcasses but not bedding.

**Fix:** Include a bounded bedding factor in the wet-month footbath term, or document hygiene as disease-only in `lat.md/community-welfare.md#Housing and pasture`.

### F4 — MEDIUM — No lameness/footbath risk in observation

Only `flyRiskBand` is published (`observe.ts:970`, `observe-views.ts:2004`); no `lamenessRiskBand` or `footbathDue` field exists `[source-verified]`. Wet-month lameness penalties land without an early signal.

**Fix:** Add both fields using `weather.precipMm > 3` and `footbathOrdinalFor` (`livestock-husbandry.ts:118`).

## Previously reported — re-verified status

| Prior item | Current status | Evidence |
|---|---|---|
| `SHEAR_HEAT_RELIEF_MONTHS` dead — LOW | RESOLVED — read for `heatRelief` labelling at `animal-care.ts:735`. | [source-verified] |
| `bcsTrend` not observed — LOW | RESOLVED — published at `foundation.ts:342` and `animal-care.ts:776`. | [source-verified] |
| No committed husbandry counterfactual | RESOLVED — lens at `lifecycle-drivers-environmental.ts:841`, present in committed reference. | [committed-artifact] + [source-verified] |

## Working mechanics (no fix needed)

- `programmePenalties` is live via `herdDiscipline` in the nightly tick (`livestock-tick.ts:722`).
- Hot/wet gates use real weather (`livestock-husbandry.ts:409-410,434,822`).
- Shear relief and strike bands are real (`:224-233,813-820`); `SHEAR_HEAT_RECOVERY_SHARE = 0.5` is live (`:1600`).
- Paid `checkBarnHygiene` mutation with enabling tool (`predation.ts:554`; `tools/registry/predation.ts:129-138`).
- Condition divergence through `conditionDrift`/`bcsTrend` (`livestock.ts`, `livestock-depth.ts:44`).
