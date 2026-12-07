# Findings and fixes - vole

Ranked Critical / High / Medium / Low. None are runtime-probed; all are source-derived.
Counts: Critical 0, High 1, Medium 2, Low 6.

---

## WLD-VOLE-03 - Payback economics saturate the preventable-loss term (High)

- **Severity:** High (economically misleading / exploitable decision)
- **Evidence:** source-verified arithmetic.
- **Exact location:** `src/farmbench/engine/wildlife.ts#wildlifeTreatmentDecision` (`:366-388`),
  `#economicThresholdForSpecies` (`:322-339`), `#wildlifeFieldFactor` (`:506-531`).
- **Why it matters:** `maxLossPct = min(0.18, pressure*damagePerAnimalDay*exposureDays)`.
  For vole `damage*exposure = 6`, so any pressure >= 0.03 is priced as the full 18%
  preventable loss. Once pressure clears the 0.1254 threshold, `netBenefit` is always
  positive and `treat` is effectively just a threshold test. But the damage path
  applies `pressure*0.05*remaining` per tick and `seasonQualityIndex` averages those
  ticks, so the realized mean quality loss is roughly `pressure*0.05*mean(seasonal)`
  (order 1-2% at pressure 0.5), not 18%. The control therefore looks ~10x more
  profitable than it is.
- **Exact fix:** reconcile the two models with one authority. Either (a) price
  preventable loss by integrating the same per-tick expression the damage path uses
  (e.g. `sum over remaining exposure days of pressure(day)*damage*efficacy`), or
  (b) if `damagePerAnimalDay` is meant as a season total, stop applying it per tick in
  `wildlifeFieldFactor` and book it once. Add a shared helper and have both
  `wildlifeTreatmentDecision` and `wildlifeFieldFactor` call it so threshold and
  damage cannot diverge.
- **Positive regression:** a vole field at pressure 0.5 with `rodent_control` shows
  `netBenefitCentsPerAcre` within 20% of the season-integrated quality loss avoided.
- **Negative regression:** a field at the threshold must not report a 0.18 loss when
  its measured season quality loss is under 0.02.

---

## WLD-VOLE-01 - Scout claims activation when an all-zero scout wrote no seam (Medium)

- **Severity:** Medium (materially misleading observation)
- **Evidence:** source-verified.
- **Exact location:** `src/farmbench/tools/registry/wildlife.ts#scout_wildlife` (`:47`, `:97-102`),
  `src/farmbench/engine/wildlife.ts#recordWildlifeObservation` (`:777-782`).
- **Why it matters:** on an unseamed field with an all-zero observation the engine
  returns unchanged state (no `wildlife` seam), but the tool returns
  `seamActive: true` and `damageModelActivated: true`. The agent believes damage is now
  modelled and may defer further scouting, while the field stays at factor 1.
- **Exact fix:** derive the response from the returned state, e.g.
  `const seamActive = recorded.state.fields[fieldIndex]?.wildlife !== undefined;`
  and return `damageModelActivated: seamActive && !seamWasActive`, plus a note when the
  all-zero shortcut skipped seam creation.
- **Positive regression:** scout a fallow/unseamed field; response reports
  `seamActive:false` and no activation.
- **Negative regression:** scout a planted host-crop field in season; seam is created
  and `damageModelActivated:true`.

---

## WLD-VOLE-02 - Install/status use unnoised hidden pressure when no sighting is fresh (Medium)

- **Severity:** Medium (hidden state; bypasses the scouting cost)
- **Evidence:** source-verified.
- **Exact location:** `src/farmbench/engine/wildlife.ts#installWildlifeControl` (`:672-683`),
  `src/farmbench/tools/registry/wildlife.ts#get_wildlife_status` (`:184-188`, `:236-245`).
- **Why it matters:** `lat.md/precision-agronomy.md` says sightings "never publish
  hidden truth", but when the seam exists and the sighting is stale both the enforced
  payback decision and the status recommendations read exact `wildlifePressure`
  (no observation noise). An agent can install advisory-only once (creating the seam)
  and then get exact-pressure payback without ever paying for a fresh scout.
- **Exact fix:** when there is no fresh observation, return no recommendations and
  refuse `requireEconomicPayback` installs with an `enablingTool: 'scout_wildlife'`
  hint; or feed the noised `wildlifeObservation` value (with an explicit
  `pressureSource: 'model'` label) rather than exact truth.
- **Positive regression:** stale sighting -> install with enforcement returns a
  specific "scout first" rejection and status omits exact-pressure recommendations.
- **Negative regression:** fresh sighting -> payback uses the observed values.

---

## WLD-VOLE-04 - Wildlife tools are not declared as requiring their key args (Low)

- **Severity:** Low (localized schema drift)
- **Evidence:** source-verified.
- **Exact location:** `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` (`:276-390`);
  entries `src/farmbench/tools/registry/wildlife.ts:29-158`.
- **Why it matters:** unlike `plant_field`, `release_beneficials` and others, the
  wildlife tools have no required-alternative groups. An empty
  `install_wildlife_control` call passes the boundary and returns `UNKNOWN_FIELD`
  instead of a `VALIDATION_ERROR` naming `fieldId`/`controlId`.
- **Exact fix:** add
  `install_wildlife_control: [['fieldId','field_id'], ['controlId','control_id']]`,
  `scout_wildlife: [['fieldId','field_id']]`, `get_wildlife_status: [['fieldId','field_id']]`.
- **Positive regression:** empty install -> `VALIDATION_ERROR` with paths for both args.
- **Negative regression:** well-formed install still dispatches to the handler.

---

## WLD-VOLE-05 - Crossfix table names an unregistered tool (Low)

- **Severity:** Low (stale reference)
- **Evidence:** source-verified.
- **Exact location:** `src/farmbench/tools/input-schema-fallbacks.ts#CROSSFIX_HANDLER_ARG_KEYS` (`:108`).
- **Why it matters:** `record_wildlife_observation` is listed but no such tool is
  registered (`wildlifeToolEntries` exposes only `scout_wildlife`,
  `install_wildlife_control`, `get_wildlife_status`). It is dead configuration.
- **Exact fix:** delete the `record_wildlife_observation` entry (the engine function of
  that name is not a public tool).
- **Positive regression:** schema-fallback parity test sees every crossfix key map to a
  registered tool.
- **Negative regression:** the three real wildlife tools keep their alias keys.

---

## WLD-VOLE-06 - Comment points enabling-tool registration at the error taxonomy (Low)

- **Severity:** Low (documentation drift)
- **Evidence:** source-verified.
- **Exact location:** `src/farmbench/engine/wildlife.ts#wildlifeControlCatalogue` comment (`:172`).
- **Why it matters:** it says the enabling tool "must stay registered in
  `tool-codes.ts`", but `tool-codes.ts` is the result-code taxonomy; tool registration
  is `tools/registry.ts` (`wildlifeToolEntries` merged at `:151`).
- **Exact fix:** change the Sync note to reference `src/farmbench/tools/registry/wildlife.ts`
  and `tools/registry.ts`.
- **Positive regression:** doc-link/lat check resolves the named file to a tool registry.
- **Negative regression:** no behavior change expected.

---

## WLD-VOLE-07 - Prompt premise drift on constants and formula (Low)

- **Severity:** Low (documentation/prompt drift)
- **Evidence:** source-verified.
- **Exact location:** prompt `wildlife-04-vole.md` item 1-2 vs
  `src/farmbench/engine/wildlife.ts:154` and `:223-228`.
- **Why it matters:** the prompt asserts `MAX_WILDLIFE_DAMAGE_SHARE = 0.4`, a
  `0.25 + 0.75x` pressure formula, and state-derived observation caps. Current source
  has 0.18, `raw*seasonal` with no baseline, and constant caps 12/30.
- **Exact fix:** update the prompt/design text to 0.18, the triangular formula and the
  constant caps (or change source if 0.4 is intended - but the module comment at
  `:150-154` argues for 0.18).
- **Positive regression:** prompt constants match `grep` of the module.
- **Negative regression:** n/a (doc-only).

---

## WLD-VOLE-08 - Vole vulnerable window (365) exceeds its seasonal band (Low)

- **Severity:** Low (misleading profile metadata)
- **Evidence:** source-verified arithmetic.
- **Exact location:** `src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES.vole` (`:65-74`),
  seasonal band `:227`.
- **Why it matters:** with `peakDay 30` and `spreadDays 120`, pressure is zero from day
  150 onward, yet `vulnerableToDay` is 365. The advertised "active days 0-365" overstates
  actual exposure by more than half a year.
- **Exact fix:** either set `vulnerableToDay` to about 150 for consistency with the
  band, or document that `vulnerable*` is a hard gate while the band is the seasonal
  envelope. Add a profile invariant `peakDay-spreadDays < vulnerableToDay` style check.
- **Positive regression:** a profile invariant test asserts the seasonal band overlaps
  the vulnerable window.
- **Negative regression:** rabbit (peak 60, spread 110, vulnerable 0-90) still passes.

---

## WLD-VOLE-09 - Status tool lacks an explicit next-step/enabling field (Low)

- **Severity:** Low (observability gap)
- **Evidence:** source-verified.
- **Exact location:** `src/farmbench/tools/registry/wildlife.ts#get_wildlife_status` (`:189-262`).
- **Why it matters:** the alert path publishes `enablingTool`, but the status read only
  has free-text `activationNotice`; a cap rejection or stale sighting has no structured
  next tool.
- **Exact fix:** add `enablingTool` (e.g. `scout_wildlife` when stale, `install_wildlife_control`
  when pressure is high and no control is active) and `controlsAtCap`/`nextExpiryDay`.
- **Positive regression:** stale status returns `enablingTool: 'scout_wildlife'`.
- **Negative regression:** fresh status with an active control returns no install hint.
