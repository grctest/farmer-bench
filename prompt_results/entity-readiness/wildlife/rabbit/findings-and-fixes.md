# Findings and fixes - rabbit

Ranked Critical / High / Medium / Low. None are runtime-probed; all are source-derived.
Counts: Critical 0, High 1 -> 2, Medium 3 -> 3, Low 5 (9 original; 10 after the enhancement pass).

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
- **Re-verified:** `wildlife.ts:311-318` gives rabbit `min(120, 90) = 90` exposure days;
  `:332-335` clamps `0.035 x 90 = 3.15` to 0.18; `:366-377` clamps the decision sum to
  0.18. `repellent` is 900 c/acre at 0.38 efficacy, so the threshold is
  `900 / (100,000 x 0.18 x 0.38) = 0.1316` and net benefit at the cap is 5,940 c/acre.
  `seasonQualityIndex` (`phenology.ts:943-976`) averages daily quality, so the season
  loss is mean-pressure x 0.035, not 3.15 x pressure (source-verified arithmetic).
- **Fix assessment:** Needs improvement. Unifying the two loss authorities is the right
  direction, but the fix must also remove the pre-comparison 0.18 clamp (or cap it at the
  season-averaged realized loss), otherwise every pressure above 0.057 still looks like
  a full 18% loss. Regression: a pressure-0.5 field must report net benefit within 20%
  of the season-integrated loss avoided; a season-integrated preventable loss below the
  900 c/acre cost must refuse.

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
- **Re-verified:** `wildlife.ts:115-123` (repellent 0.38 / 30 d / 0.009), `:274-293`
  (efficacy 0.11 at expiry), `:298-308` (max over targets) and `:311-318` (90-day rabbit
  exposure) are unchanged (source-verified).
- **Fix assessment:** Valid with caveat. `targetObservedPressure` is shared by the
  crow/deer/goose decisions; switching it to rabbit-only globally would regress those
  reports (a goose-justified netting decision would lose its pressure basis). Prefer a
  per-call target scope or an explicit `pressureBasis` label, and add a dedicated durable
  rabbit control rather than stretching the 30-day repellent.
- **Collision:** WLD-crow-M1, WLD-deer-M1 and WLD-goose-M1 also price through
  `targetObservedPressure`; a shared-helper change must be coordinated across all four.

---

## WLD-RABBIT-01 (Medium -> High) - Scout claims activation when an all-zero scout wrote no seam

- **Severity:** High (materially misleading observation; re-graded from Medium for consistency with WLD-crow-H1, WLD-deer-H1 and WLD-goose-H1, which report the identical defect)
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
- **Re-verified:** `wildlife.ts:777-782` still returns the unchanged state, and
  `tools/registry/wildlife.ts:47,101-102` still charges and reports
  `seamActive:true`, `damageModelActivated:!seamWasActive` (source-verified). The prompt
  note that WLD-*-08 is resolved only covers the engine boundary. Same defect/fix as the
  other three wildlife reports - fix once in the shared handler.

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
- **Re-verified:** `wildlife.ts:672-676` still falls back to hidden pressure with
  `options.seed ?? 'farmbench'`; `tools/registry/wildlife.ts:178,184-188` and
  `:236-245` still read it for status recommendations, and `:141` still defaults the
  seed (source-verified). Same root as WLD-crow/deer/goose-M3; this report is the
  canonical multi-path description.

---

## WLD-RABBIT-04 (Low; stale line reference corrected) - Wildlife tools are not declared as requiring their key args

- **Severity:** Low (localized schema drift)
- **Evidence:** source-verified.
- **Exact location:** `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` (`:446-560`; originally cited `:276-390`, which now holds unrelated schema-narrowing helpers).
- **Why it matters:** an empty `install_wildlife_control` call passes the boundary and
  returns `UNKNOWN_FIELD` instead of a `VALIDATION_ERROR` naming `fieldId`/`controlId`.
- **Exact fix:** add required-alternative groups for `install_wildlife_control`
  (`fieldId`/`field_id`, `controlId`/`control_id`), `scout_wildlife` and
  `get_wildlife_status` (`fieldId`/`field_id`).
- **Positive regression:** empty install -> `VALIDATION_ERROR` with both paths.
- **Negative regression:** well-formed install still dispatches.
- **Re-verified:** `REQUIRED_TOOL_ARGS` (`registry.ts:446-560`) still has no entry for
  `install_wildlife_control`, `scout_wildlife` or `get_wildlife_status`, so their
  hand-written schemas carry no required alternatives (`registry/wildlife.ts:120-126`;
  `schema-extras.ts:20-45`) (source-verified).

---

## WLD-RABBIT-05 - Crossfix table names an unregistered tool (Low)

- **Severity:** Low (stale reference)
- **Evidence:** source-verified.
- **Exact location:** `src/farmbench/tools/input-schema-fallbacks.ts#CROSSFIX_HANDLER_ARG_KEYS` (`:108`).
- **Why it matters:** `record_wildlife_observation` is not a registered tool.
- **Exact fix:** delete that entry.
- **Positive regression:** parity test asserts every crossfix key maps to a registered tool.
- **Negative regression:** the three real wildlife tools keep their alias keys.
- **Re-verified:** `input-schema-fallbacks.ts:108` still lists `record_wildlife_observation`,
  and a repo-wide grep finds no other reference to that tool name (source-verified).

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
- **Re-verified:** the `wildlifeControlCatalogue` Sync comment at `wildlife.ts:169-172`
  still says the enabling tool must stay registered in `tool-codes.ts`; the actual
  registry is `tools/registry.ts` + `tools/registry/wildlife.ts` (source-verified).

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
- **Re-verified:** `prompts/plan-prompt/wildlife-05-rabbit.md:3,42-48` still says 0.4,
  `0.25 + 0.75x` and state-derived caps; `wildlife.ts:154,223-228,139-148` has 0.18,
  `raw x seasonal` and constant caps 4/12/30 (source-verified vs historical).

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
- **Re-verified:** the `get_wildlife_status` payload (`registry/wildlife.ts:189-262`) has
  `activationNotice` (`:203-204`) but no structured `enablingTool`; control entries
  carry threshold/payback but not `nextExpiryDay` (source-verified).

---

## New findings (enhancement pass)

## NEW-01 - Rabbit seasonal band runs 79 days past the damage window (Medium)

- **Severity:** Medium (misleading observation / partial mechanic)
- **Evidence:** source-verified.
- **Exact location:** `src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES.rabbit`
  (`:75-84`), `#wildlifePressure` (`:223-228`), `#wildlifeVulnerableOnDay` (`:488-500`).
- **Why it matters:** rabbit pressure is positive on run days 1-169 (peak 60, spread
  110), but damage requires `clock.day <= vulnerableToDay = 90`. On days 91-169
  `scout_wildlife`, `get_wildlife_status` and the install payback still report rabbit
  pressure that can never reduce yield, so an agent can pay for a scout or a control
  against pressure that is inconsequential. Same defect class as WLD-crow-M4 and
  WLD-goose-M4; this report did not cover it.
- **Exact fix:** zero pressure outside the vulnerable window (or expose an explicit
  `outsideDamageWindow` reason in status/decision data), and use
  `wildlifeVulnerableOnDay` when pricing the install decision.
- **Positive regression:** day 60 -> pressure drives damage and recommendations.
- **Negative regression:** day 120 -> pressure is zero or the decision reports
  `outsideDamageWindow` and does not recommend treatment.

## Enhancement pass summary

Re-verified all 9 original findings against current source. No runtime probe: seed 42,
ruleset `realism_v1`, "standard diversified farm", horizon 365 days; runtime not
re-probed.

- **Confirmed (7):** WLD-RABBIT-02, WLD-RABBIT-03, WLD-RABBIT-05, WLD-RABBIT-06,
  WLD-RABBIT-07, WLD-RABBIT-08, WLD-RABBIT-09.
- **Corrected (2):** WLD-RABBIT-01 (Medium -> High, matching the identical H1 defect in
  the other three wildlife reports), WLD-RABBIT-04 (stale `REQUIRED_TOOL_ARGS` line range
  `:276-390` -> `:446-560`).
- **Invalidated (0).**
- **Superseded (0).**
- **New (1):** NEW-01 (rabbit band extends to day 169 while damage stops at day 90).
- **Needs-runtime (0).** Actual rabbit-control profit still needs an authorized
  dispatcher probe.
