# Findings and fixes — weather-fly-lameness farmer

Severity-ranked; all claims **source-verified**, no runtime probe.

## F1 — HIGH — `dip_footbath` silently opts a herd into the full parasite programme

`src/farmbench/tools/registry/animal-care.ts:1638-1650` calls `recordFootbath` (`livestock-husbandry.ts:141-151`), which creates `herd.parasiteProgramme` containing only a footbath stamp. `herdDiscipline` then takes the `programme !== undefined` branch (`livestock-husbandry.ts:383-415`) instead of the lenient `else if (sheepFlySeason)` branch, so a beef/dairy herd that had **zero** fly/FEC/housing penalties now takes `no FEC-driven drench plan` (+0.15) and `fly control not set` (+0.2) when hot. The mitigation can increase total penalty.
**Fix:** make each penalty independent of programme existence (evaluate FEC, fly and footbath handles from their own stamps), or have `recordFootbath` write a dedicated `footbath` seam that `footbathOrdinalFor` reads without creating `parasiteProgramme`.

## F2 — MEDIUM — Fly-strike is automatically live only for sheep

`src/farmbench/engine/livestock-husbandry.ts:416` gates the unmanaged worst-case branch on `sheepFlySeason`; non-sheep ruminants in fly season with no programme take no strike penalty, contradicting `lat.md/livestock-systems.md:45` ("fly strike begins at 27 °C, never opt-in").
**Fix:** widen the branch to all ruminants, keep species-specific `strike`/mortality bands, and preserve the `manage_livestock action=fly_control` enabling notice.

## F3 — MEDIUM — Barn hygiene does not feed lameness

`checkBarnHygiene` (`predation.ts:554-589`) sets bedding/pest state that only reaches `predationIntroductionMultiplier` (disease) at `livestock-tick.ts:906`; `programmePenalties` lameness (`:822-836`) never reads it.
**Fix:** include a bounded hygiene factor from `beddingConditionPct` in the wet-month footbath term.

## F4 — MEDIUM — No lameness / footbath risk in observation

`observe.ts:914` publishes only `flyRiskBand` (populated at `observe-views.ts:2220-2228`); no wet-month lameness band or footbath-due hint exists, so penalties land without an early signal.
**Fix:** add `lamenessRiskBand` and `footbathDue` to the herd view using `weather.precipMm > 3` and `footbathOrdinalFor`.

## F5 — LOW — `SHEAR_HEAT_RELIEF_MONTHS` is dead

`livestock-husbandry.ts:1594` is never read; relief depends only on the 120-day shear stamp (`:1616-1626`).
**Fix:** consume the month band or delete the constant and document stamp-only relief.

## F6 — LOW — `bcsTrend` not observed

`livestock-depth.ts#bcsTrend` is documented in `lat.md/nutrient-herd-detail.md:53` but absent from the herd observation projection.
**Fix:** export it in `observe-views.ts` herd view.

## Working mechanics

`programmePenalties` live via `herdDiscipline` in the nightly tick (`livestock-tick.ts:722,743-744`); hot/wet gates from `weatherForRunDay` (`livestock-husbandry.ts:186-197,409-410,434-435`); real shearing relief and strike bands (`:224-239,813-816`); `checkBarnHygiene` paid mutation and nightly decay (`predation.ts:554-589,606-623`); condition divergence through `conditionDrift` (`livestock.ts:294`).
