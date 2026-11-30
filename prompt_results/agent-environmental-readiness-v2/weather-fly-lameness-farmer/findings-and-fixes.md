# Findings and fixes — weather-fly-lameness farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence is `[source-verified]` by direct read unless labeled `[committed-artifact]`. A finding stays open only if it still reproduces in current source; closed items are moved to `## Resolved since the prior audit`.

**Verdict:** Husbandry penalties and shear relief remain live. Four findings remain (1 high, 3 medium): a footbath silently opts a herd into the full parasite programme, unmanaged fly-strike is sheep-only, hygiene does not touch lameness, and no lameness risk is observed. Three prior items resolved.

## Open findings (4)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F1 | HIGH | `dip_footbath` opts a herd into the full parasite programme and can increase penalties | `[source-verified]` | `engine/livestock-husbandry.ts#recordFootbath`/`herdDiscipline`; `tools/registry/animal-care.ts` |
| F2 | MEDIUM | Unmanaged fly-strike worst case is sheep-only | `[source-verified]` | `engine/livestock-husbandry.ts` `sheepFlySeason`/`programmePenalties` |
| F3 | MEDIUM | Barn hygiene does not reduce lameness (nor predation kills) | `[source-verified]` | `engine/predation.ts#checkBarnHygiene`; `engine/livestock-tick.ts` |
| F4 | MEDIUM | No lameness/footbath risk in observation | `[source-verified]` | `engine/observe.ts`; `engine/observe-views.ts` |

### F1 — HIGH — Footbath opts into the full parasite programme

`recordFootbath` creates `herd.parasiteProgramme` with only a footbath stamp; `herdDiscipline` then takes the `programme !== undefined` branch instead of the lenient unmanaged path, so a herd with no FEC and no fly control takes `no FEC-driven drench plan` (+0.15) and `fly control not set` (+0.2). A mitigation can increase total penalty.
**Fix:** evaluate each penalty from its own stamp, or write a dedicated `footbath` seam read by `footbathOrdinalFor` without creating `parasiteProgramme`.
**Regression scenarios:** positive — a footbath-only herd keeps the lenient unmanaged penalties; negative — the footbath raises penalties relative to no footbath.

### F2 — MEDIUM — Unmanaged fly-strike worst case is sheep-only

`sheepFlySeason = herd.speciesId === 'sheep' && isFlySeason(...)` gates the unmanaged worst-case branch; non-sheep ruminants in fly season with no programme take the legacy quiet path, though the programme branch charges 0.2 to non-sheep.
**Fix:** widen the unmanaged branch to all ruminants with species-specific strike/mortality bands, preserving the `manage_livestock action=fly_control` notice.
**Regression scenarios:** positive — an untreated dairy herd in fly season takes a strike penalty and a notice; negative — only sheep ever take the unmanaged worst case.

### F3 — MEDIUM — Hygiene does not reduce lameness

`checkBarnHygiene` writes bedding/pest state that reaches only `predationIntroductionMultiplier` (disease). `programmePenalties` lameness reads the footbath stamp, and `predationRisk` reads controls/guardians/disposal/carcasses but not bedding.
**Fix:** include a bounded bedding factor in the wet-month footbath term, or document hygiene as disease-only in `lat.md/community-welfare.md#Housing and pasture`.
**Regression scenarios:** positive — cleaner bedding lowers the wet-month lameness penalty; negative — hygiene spend leaves lameness unchanged.

### F4 — MEDIUM — No lameness/footbath risk observed

Only `flyRiskBand` is published; no `lamenessRiskBand` or `footbathDue` field exists, so wet-month lameness penalties land without an early signal.
**Fix:** add both fields from `weather.precipMm > 3` and `footbathOrdinalFor` (`livestock-husbandry.ts`).
**Regression scenarios:** positive — the agent sees rising lameness risk before the penalty; negative — the penalty appears with no advance observation.

## Resolved since the prior audit

| Prior item | Current status | Closing current symbol |
|---|---|---|
| `SHEAR_HEAT_RELIEF_MONTHS` dead — LOW | RESOLVED `[source-verified]` | read for `heatRelief` labelling in `tools/registry/animal-care.ts` |
| `bcsTrend` not observed — LOW | RESOLVED `[source-verified]` | published via `foundation.ts` and `animal-care.ts` |
| No committed husbandry counterfactual | RESOLVED `[committed-artifact]` + `[source-verified]` | lens at `lifecycle-drivers-environmental.ts:841` |

## Evidence chain (no fix needed)

`programmePenalties` is live through `herdDiscipline` in the nightly tick; hot/wet gates use real weather; shear relief and strike bands plus `SHEAR_HEAT_RECOVERY_SHARE` are live; paid `checkBarnHygiene` carries an enabling tool; condition divergence flows through `conditionDrift`/`bcsTrend`. No live provider or full suite was run.
