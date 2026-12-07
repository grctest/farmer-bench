# Findings and fixes - rabbit

Ranked Critical / High / Medium / Low. None are runtime-probed; all are source-derived.
Counts: Critical 0, High 1, Medium 3, Low 5.

---

## WLD-RABBIT-03 - Payback economics saturate the preventable-loss term (High)

- **Severity:** High (economically misleading / exploitable decision)
- **Evidence:** source-verified arithmetic.
- **Exact location:** `src/farmbench/engine/wildlife.ts#wildlifeTreatmentDecision` (`:366-388`),
  `#economicThresholdForSpecies` (`:322-339`), `#wildlifeFieldFactor` (`:506-531`).
- **Why it matters:** `maxLossPct = min(0.18, pressure*damage*exposureDays)`. For rabbit
  `damage*exposure = 0.035*90 = 3.15`, so any pressure >= 0.057 is priced at the full
  18% preventable loss. Above the 0.1316 threshold, `netBenefit` is always positive and
  `treat` is effectively a threshold test. The damage path applies
  `pressure*0.035*remaining` per tick and the season index averages it, so the realized
  mean loss is far below 18%. The control looks much more profitable than it is.
- **Exact fix:** use one loss authority for both paths - integrate the per-tick damage
  expression over the remaining exposure window (or book the season total once instead
  of per tick). Both `wildlifeTreatmentDecision` and `wildlifeFieldFactor` should call
  the same helper so threshold and damage cannot diverge.
- **Positive regression:** a rabbit field at pressure 0.5 with `repellent` reports a
  net benefit within 20% of the season-integrated quality loss avoided.
- **Negative regression:** a field at the threshold must not report 0.18 loss when its
  measured season quality loss is under 0.02.

---

## WLD-RABBIT-08 - The only rabbit control is short-lived and multi-target (Medium)

- **Severity:** Medium (partial mechanic / economically material)
- **Evidence:** source-verified.
- **Exact location:** `src/farmbench/engine/wildlife.ts#WILDLIFE_CONTROLS.repellent`
  (`:115-123`), `#controlEfficacy` (`:274-293`), `#targetObservedPressure` (`:298-308`),
  `#wildlifeExposureDaysForSpecies` (`:311-318`).
- **Why it matters:** only `repellent` targets rabbit, with 0.38 efficacy, 30-day
  persistence and 0.009/day habituation. Rabbit is vulnerable for 90 days and peaks on
  day 60, after the first repellent has expired; efficacy at expiry is ~0.11. Full-cost
  re-installation is needed to cover the window, so the payback figure (which assumes
  the published efficacy) is optimistic. Additionally `targetObservedPressure` takes
  the max over deer/rabbit/goose, so a deer sighting can trigger a purchase that the
  audit attributes to rabbit pressure.
- **Exact fix:** give rabbit a dedicated durable control profile (or extend repellent
  persistence over the rabbit window), and make the rabbit decision read
  `observations['rabbit']` rather than the max over all targets (or clearly label the
  multi-target basis in the response).
- **Positive regression:** with rabbit pressure 0.5 and no deer/goose, the install
  decision and reported benefit use rabbit-only pressure.
- **Negative regression:** a deer-only sighting does not report rabbit payback.

---

## WLD-RABBIT-01 - Scout claims activation when an all-zero scout wrote no seam (Medium)

- **Severity:** Medium (materially misleading observation)
- **Evidence:** source-verified.
- **Exact location:** `src/farmbench/tools/registry/wildlife.ts#scout_wildlife` (`:47`, `:97-102`),
  `src/farmbench/engine/wildlife.ts#recordWildlifeObservation` (`:777-782`).
- **Why it matters:** on an unseamed field with an all-zero observation the engine
  returns unchanged state, but the tool returns `seamActive:true` and
  `damageModelActivated:true`. The agent may stop scouting while the field stays at
  factor 1.
- **Exact fix:** derive the response from the returned state
  (`recorded.state.fields[fieldIndex]?.wildlife !== undefined`) and report activation
  only when the seam was actually created; add a note when the all-zero shortcut skipped
  it.
- **Positive regression:** scout a fallow/unseamed field -> `seamActive:false`.
- **Negative regression:** scout a planted host-crop field in season -> seam created and
  `damageModelActivated:true`.

---

## WLD-RABBIT-02 - Install/status use unnoised hidden pressure when no sighting is fresh (Medium)

- **Severity:** Medium (hidden state; bypasses scouting cost)
- **Evidence:** source-verified.
- **Exact location:** `src/farmbench/engine/wildlife.ts#installWildlifeControl` (`:672-683`),
  `src/farmbench/tools/registry/wildlife.ts#get_wildlife_status` (`:184-188`, `:236-245`).
- **Why it matters:** `lat.md/precision-agronomy.md` says sightings never publish hidden
  truth, but with a stale sighting and an active seam the enforced payback and status
  recommendations read exact `wildlifePressure`. One advisory-only install creates the
  seam, after which exact-pressure payback is available without paying for a scout.
- **Exact fix:** with no fresh sighting, omit recommendations and refuse enforced
  installs with an `enablingTool: 'scout_wildlife'` hint; or use the noised
  `wildlifeObservation` with an explicit `pressureSource` label.
- **Positive regression:** stale sighting -> enforced install rejected with "scout first".
- **Negative regression:** fresh sighting -> payback uses observed values.

---

## WLD-RABBIT-04 - Wildlife tools are not declared as requiring their key args (Low)

- **Severity:** Low (localized schema drift)
- **Evidence:** source-verified.
- **Exact location:** `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` (`:276-390`).
- **Why it matters:** an empty `install_wildlife_control` call passes the boundary and
  returns `UNKNOWN_FIELD` instead of a `VALIDATION_ERROR` naming `fieldId`/`controlId`.
- **Exact fix:** add required-alternative groups for `install_wildlife_control`
  (`fieldId`/`field_id`, `controlId`/`control_id`), `scout_wildlife` and
  `get_wildlife_status` (`fieldId`/`field_id`).
- **Positive regression:** empty install -> `VALIDATION_ERROR` with both paths.
- **Negative regression:** well-formed install still dispatches.

---

## WLD-RABBIT-05 - Crossfix table names an unregistered tool (Low)

- **Severity:** Low (stale reference)
- **Evidence:** source-verified.
- **Exact location:** `src/farmbench/tools/input-schema-fallbacks.ts#CROSSFIX_HANDLER_ARG_KEYS` (`:108`).
- **Why it matters:** `record_wildlife_observation` is not a registered tool.
- **Exact fix:** delete that entry.
- **Positive regression:** parity test asserts every crossfix key maps to a registered tool.
- **Negative regression:** the three real wildlife tools keep their alias keys.

---

## WLD-RABBIT-06 - Comment points enabling-tool registration at the error taxonomy (Low)

- **Severity:** Low (documentation drift)
- **Evidence:** source-verified.
- **Exact location:** `src/farmbench/engine/wildlife.ts#wildlifeControlCatalogue` comment (`:172`).
- **Why it matters:** `tool-codes.ts` is the result-code taxonomy; registration is in
  `tools/registry.ts` / `tools/registry/wildlife.ts`.
- **Exact fix:** update the Sync note to name the registry.
- **Positive regression:** lat/doc check resolves the named file to a tool registry.
- **Negative regression:** no behavior change.

---

## WLD-RABBIT-07 - Prompt premise drift on constants and formula (Low)

- **Severity:** Low (documentation/prompt drift)
- **Evidence:** source-verified.
- **Exact location:** prompt `wildlife-05-rabbit.md` items 1-2 vs
  `src/farmbench/engine/wildlife.ts:154` and `:223-228`.
- **Why it matters:** the prompt asserts a 0.4 damage share, a `0.25 + 0.75x` formula and
  state-derived caps; source has 0.18, `raw*seasonal` and constant caps 12/30.
- **Exact fix:** update the prompt/design text (or change source only if 0.4 is truly
  intended, contrary to the module comment at `:150-154`).
- **Positive regression:** prompt constants match the module.
- **Negative regression:** n/a (doc-only).

---

## WLD-RABBIT-09 - Status tool lacks an explicit next-step/enabling field (Low)

- **Severity:** Low (observability gap)
- **Evidence:** source-verified.
- **Exact location:** `src/farmbench/tools/registry/wildlife.ts#get_wildlife_status` (`:189-262`).
- **Why it matters:** alerts publish `enablingTool`, but status has only free-text
  `activationNotice`; stale sightings and the control cap have no structured next tool.
- **Exact fix:** add `enablingTool` (`scout_wildlife` when stale,
  `install_wildlife_control` when pressure is high with no active control) plus
  `controlsAtCap`/`nextExpiryDay`.
- **Positive regression:** stale status returns `enablingTool: 'scout_wildlife'`.
- **Negative regression:** fresh status with an active control returns no install hint.
