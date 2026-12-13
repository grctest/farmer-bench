# Findings and fixes - vertebrate-pest farmer

Ranked, source-verified against current `src/farmbench`. No runtime probe.

Counts: **Critical 0, High 0, Medium 1, Low 5**.

Prior-review note: the prompt lists M-62-1 as still open. It is re-confirmed below at its current symbols. The prompt's resolved items (`wildlifeTreatmentDecision` real fields with `get_wildlife_status` publication, `enforcePayback` default, `freshWildlifeObservation`-backed status, published `WILDLIFE_CONTROLS`) were re-checked in current source and are not re-reported.

---

## Medium

### W-01 - Paid scouting (or an advisory install) activates hidden-pressure damage that the agent cannot see once the sighting ages

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/wildlife.ts#recordWildlifeObservation` (`wildlife.ts:779-833`) creates the seam; `#wildlifeFieldFactor` (`:506-533`) drives damage from hidden `#wildlifePressure` (`:204-232`); disclosure at `src/farmbench/tools/registry/wildlife.ts:36`, `:190-232` and `src/farmbench/engine/observe-alerts.ts:3486-3524`.
- Why: the sighting is noisy, bounded to 30 days and per-species, while the loss follows the hidden seeded truth indefinitely. After 30 days `freshWildlifeObservation` returns undefined, so `wildlifeAlerts` (`:835-885`) and the Night complaint path (`community.ts:1314-1360`) go silent while the damage factor keeps reducing quality to harvest. The agent can infer only the aggregate loss (`1 - fieldDamageFactor`), not which species to target, and the install description (`registry/wildlife.ts:118-120`) does not disclose that installing itself activates the model.
- Exact fix: (a) expose a bounded, labelled estimate of per-species pressure derived from the damage factor and the published damage bands, or (b) raise an "observation overdue" alert naming `scout_wildlife` whenever the seam is active and the latest observation is stale, and (c) state the activation in the install description as the scout description already does.
- Positive regression: a field whose sighting aged past 30 days still shows a high alert naming `scout_wildlife`, status labels pressure as unknown, and the damage factor is unchanged.
- Negative regression: a field with no wildlife seam returns factor 1 and no alert.

---

## Low

### W-02 - `recordWildlifeObservation` persists caller values without clamping

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/wildlife.ts#recordWildlifeObservation` (`wildlife.ts:779-833`).
- Why: any number - negative, above 1, NaN - is stored for a known species key, and `observedWildlifePressure` later takes a max over them, so a caller of the exported engine seam can poison status and complaints. The public tool supplies bounded values.
- Exact fix: clamp each value to [0,1] or reject non-finite values with `INVALID_QUANTITY`.
- Positive regression: a record with 1.7 or -0.2 is stored as 1 / 0.
- Negative regression: a normal 0.42 observation is unchanged.

### W-03 - `scout_wildlife` admits `noiseMultiplier` but hardcodes 1

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/registry/wildlife.ts:46`, `:104-106`; surface entry `noiseMultiplier` in `src/farmbench/tools/input-schema-fallbacks.json` and `CROSSFIX_HANDLER_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:108-109`).
- Why: the key is declared and classified as honoured by the surface, yet the handler ignores it and echoes it in `ignoredArgs`. Ignoring caller noise is the right engine-safety choice, but the surface claims the opposite.
- Exact fix: reclassify `noiseMultiplier` as `echoed` (or `unsupported`) and align the CROSSFIX comment, or actually apply the documented clamp.
- Positive regression: a request with `noiseMultiplier: 2` either returns wider-bounded noise or is rejected as unsupported, consistently with its classification.
- Negative regression: a plain scout call is unaffected.

### W-04 - Stale status silently computes recommendations from hidden pressure

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/registry/wildlife.ts:184-232` (`decisionValues = observation?.values ?? wildlifePressure(seed, state.clock, field)`).
- Why: `observedPressure` is correctly null and `staleObservation` true, yet the recommendation block (`treat`, `netBenefitCents`, ...) is computed from the hidden seeded truth. The agent is told the observation is stale while being advised from secret data, an inconsistency that also partially leaks the hidden draw.
- Exact fix: when the sighting is stale, omit recommendations (or label them `basis: 'hidden-engine-pressure-estimate'`), and require a fresh scout.
- Positive regression: a stale field returns `staleObservation: true` with no recommendations.
- Negative regression: a fresh field still gets recommendations matching its sighting.

### W-05 - Scouting an unplanted field charges the fee and records nothing

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/registry/wildlife.ts:60-96`; `src/farmbench/engine/wildlife.ts:800-806`.
- Why: `wildlifePressure` is zero for every species when the crop is not a host (`'fallow'`), and `recordWildlifeObservation` returns the state unchanged for an all-zero draw on a seam-less field, but the tool still posts the scouting ledger entry. The agent pays for a visit that cannot persist a record.
- Exact fix: refuse before charging with `NO_ACTIVE_CROP` (or skip the ledger when the record was not written) and name the enabling action (`plant_field`).
- Positive regression: scouting a fallow field returns `NO_ACTIVE_CROP` and cash is unchanged.
- Negative regression: a planted field still pays the standard fee and stores the sighting.

### W-06 - The measured economic bands are provisional and the aggregate damage cap hides per-species attribution

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/wildlife.ts#MAX_WILDLIFE_DAMAGE_SHARE` (`wildlife.ts:154`), `WILDLIFE_PROFILES` (`:34-89`).
- Why: damage per animal-day and control efficacy are estimate bands with no calibration record; the 0.18 cap is just under the 0.185 band sum, so at high multi-species pressure the cap erases which species caused the loss - compounding W-01.
- Exact fix: register the bands in the provisional/source registers like other estimate constants, and publish a per-species pre-cap contribution in status (bounded, noisy) so attribution survives the cap.
- Positive regression: status shows per-species damage shares that sum to the cap.
- Negative regression: a single-species field reports the same factor as today.
