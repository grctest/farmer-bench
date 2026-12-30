# Findings and fixes

Re-derived from current `src/` on 2026-12-29 for `prompts/scenario-prompts/62-vertebrate-pest-farmer.md`.

Evidence class: `source-verified` only. No runtime probe, no `bun test`, no full check chain, no live provider. Scope is the vertebrate-pest loop only.

## Resolved since the prior audit (confirmed, not open)

| Id | Prior status | Current evidence |
|---|---|---|
| M-62-2 | resolved | `wildlifeTreatmentDecision` (`src/farmbench/engine/wildlife.ts`) now returns `treat`, `economicThreshold`, `preventableLossCentsPerAcre`, `netBenefitCentsPerAcre`, and optional whole-field totals; `get_wildlife_status` publishes them per candidate and per installed control; `install_wildlife_control` returns the decision fields; `WILDLIFE_CONTROLS` is published through `buildObservation`; stale status pressure is nulled via `freshWildlifeObservation` / `observedWildlifePressureStatus`. |

## Open findings

### M-62-1 — Medium — a paid scouting observation activates hidden-pressure damage with no control installed

**Status:** open (confirmed at the current symbols).

**Evidence (source-verified):**

- `recordWildlifeObservation` (`src/farmbench/engine/wildlife.ts`) writes `field.wildlife = { controls, observations }` whenever `values` is not all-zero, regardless of whether any control is installed.
- `wildlifeFieldFactor` (`src/farmbench/engine/wildlife.ts`) returns a damage factor whenever `field.wildlife !== undefined` and a stand is planted, using the hidden `wildlifePressure` draw. `fieldPestQuality` (`src/farmbench/engine/agronomy.ts`, call sites ~1729 and ~2236) consumes it every tick, so the loss settles through `cropStand.qualityHistory` and harvest.
- The loss magnitude per species is gated by `economicThresholdForSpecies` and the 0.18 cap, but the agent only sees `fieldDamageFactor` (aggregate) and a noisy per-species `values` record; the per-species hidden draw that actually sets the damage is never published, and after 30 days the observation goes stale while the hidden damage continues.
- `scout_wildlife`'s description does disclose "Scouting activates the wildlife damage model for this field", so the activation is partly disclosed; the driver of the loss is not.

**Fix:** keep the opt-in activation but either (a) split discovery from enforcement so `recordWildlifeObservation` activates damage only when a control is installed on the field, or (b) publish the per-species hidden hazard band that drives the loss (e.g. `pressureAboveThreshold`/`damageShare` per species without exposing the raw draw), and make the tool description state that a lone scouting visit begins loss accrual. Preferred: gate damage on a control being present or on an explicit `activateDamageModel` opt-in, so a scout is a read, not an implicit economic commitment. Exact owners: `src/farmbench/engine/wildlife.ts#recordWildlifeObservation`, `#wildlifeFieldFactor`; `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries`.

**Regression scenarios:**

- Positive: plant a crop, `scout_wildlife` only (no control), advance 10 days → `wildlifeFieldFactor` must remain 1 (or the response must expose the named species and expected damage share so the loss is attributable).
- Negative: install a control on the same field → `fieldDamageFactor` must drop by exactly that control's effective suppression and never drop below `1 − MAX_WILDLIFE_DAMAGE_SHARE`.

### VP-62-1 — Medium — `install_wildlife_control` advertises `advisory_only` / `enforce_payback` that do nothing

**Evidence (source-verified):**

- `schemaWithExtraArgs` (`src/farmbench/tools/registry/schema-extras.ts`) resolves provider keys from `fallbackArgKeysFor('install_wildlife_control')`; `canonicalArgKeys` (`src/farmbench/tools/registry.ts`) keeps the snake spelling, so the provider advertises `advisory_only` and `enforce_payback` (not `advisoryOnly`/`enforcePayback`).
- The handler (`src/farmbench/tools/registry/wildlife.ts`, line ~160) reads only `input['advisoryOnly'] !== true`.
- `normalizeToolArgKeys` (`src/farmbench/tools/registry-types.ts`) mirrors snake→camel only when the value is a non-empty string or finite number; booleans are not mirrored. Verified: `normalizeToolArgKeys({ advisory_only: true })` returns only `advisory_only`; `normalizeToolArgKeys({ enforce_payback: true })` returns only `enforce_payback`.
- `enforcePayback` is never read anywhere in the handler or engine, and the handler does not echo it in `ignoredArgs`; the result only carries `economicPaybackAdvisoryOnly`. So the documented research override cannot be reached through the advertised schema, and the payback flag is a silent ignore (violates the project's ignored-argument policy in `lat.md/tool-domains.md`).

**Fix:** in `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries` read the alias pair explicitly (`input['advisoryOnly'] === true || input['advisory_only'] === true`) and fold `enforcePayback`/`enforce_payback` into the same decision (`requireEconomicPayback = !(advisoryOnly) && enforcePayback !== false`), OR remove `enforce_payback` from `TOOL_ARG_KEYS_BY_NAME` and add an `advisoryOnly` provider key. Also add the pair to `AUDITED_TOOL_ARG_KEYS` with a disposition so `ignoredArgPolicyReport` covers it. Prefer explicit handler reads so booleans work under the current boolean-agnostic `normalizeToolArgKeys`.

**Regression scenarios:**

- Positive: call `install_wildlife_control` with `advisory_only: true` on a below-threshold field → purchase recorded (research mode), `economicPaybackAdvisoryOnly: true` in data.
- Negative: same call without the flag → `BELOW_ECONOMIC_THRESHOLD`, no cash movement, no control record; `enforce_payback: false` with `advisory_only` absent must not bypass the gate unless explicitly documented.

### VP-62-2 — Medium — stale `get_wildlife_status` derives recommendations from hidden pressure

**Evidence (source-verified):**

- `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries` `get_wildlife_status`:
  `decisionValues = observation?.values ?? (field.wildlife === undefined ? undefined : wildlifePressure(seed, state.clock, field))`.
- When the latest sighting is older than 30 days, `freshWildlifeObservation` is `undefined`, so `decisionValues` falls back to the hidden `wildlifePressure` draw and the response still carries `recommendations[]` with `treat`, `economicThreshold`, `netBenefitCentsPerAcre` etc.
- This contradicts the tool description ("With a fresh sighting ... also returns economic recommendations") and the stale-null contract ("a stale sighting reports null pressure rather than stale numbers"), and gives an agent a hidden-truth oracle for the seeded draw.

**Fix:** in the `get_wildlife_status` handler, compute recommendations only when `observation !== undefined`; when stale, return `recommendations: undefined` with an `enablingTool: 'scout_wildlife'` hint. Do not pass hidden `wildlifePressure` into any agent-visible decision field; keep it only for the aggregate `fieldDamageFactor` (which is already disclosed) or split that into an explicit hazard indicator.

**Regression scenarios:**

- Positive: scout, advance 31 days, call `get_wildlife_status` → `observedPressure` is `null`, `staleObservation` is `true`, `recommendations` is absent, and the hint names `scout_wildlife`.
- Negative: fresh sighting → recommendations present and their `treat` derives from the fresh noisy observation only (re-scout with the same seed changes `treat` only through the fresh noise, not through a hidden fallback).

### VP-62-3 — Medium — payback gate prices every crop at a flat provisional value

**Evidence (source-verified):**

- `installWildlifeControl` (`src/farmbench/engine/wildlife.ts`) passes `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` (100,000¢) to `wildlifeTreatmentDecision`; `get_wildlife_status` and the installed-control projection call `economicThresholdForSpecies` with the same default.
- `pestCropValueCentsPerAcre` (`src/farmbench/engine/pests.ts`) already derives a crop value from catalog yield ceiling × base price and is used elsewhere, but is not used here.
- Consequence: for a low-value crop the gate overstates the benefit and can allow an unprofitable purchase; for a high-value crop it can refuse a profitable one. The constant is documented provisional, but it is the enforced cash gate.

**Fix:** resolve the crop value from state/catalog in `installWildlifeControl` (`pestCropValueCentsPerAcre` on the field's catalog crop, falling back to the provisional constant only when the catalog value is absent) and thread it through `wildlifeTreatmentDecision` and `economicThresholdForSpecies`; surface the value used (`cropValueCentsPerAcre`) in the install and status responses so the threshold is auditable.

**Regression scenarios:**

- Positive: two fields with the same acres and fresh pressure but crops with different catalog values produce different `economicThreshold` and `netBenefitCentsPerAcre`, and the gate allows/refuses accordingly.
- Negative: a crop missing catalog price/yield still falls back to the provisional 100,000¢ and the response labels the fallback explicitly.

### VP-62-4 — Low — `scout_wildlife` charges no owner hours and ignores `noise_multiplier`

**Evidence (source-verified):**

- Handler (`src/farmbench/tools/registry/wildlife.ts`) charges `scoutingCostCents(field.acres)` but never calls `scoutingOwnerHours`/`ownerHoursError`, unlike `scout_field` (`src/farmbench/tools/registry/info-economy.ts`, lines ~743–753).
- The handler hard-codes `const noiseMultiplier = 1;` and only echoes `ignoredArgs` when the caller supplied it. The provider schema advertises `noise_multiplier`; its value has no effect.

**Fix:** either charge owner hours through the shared helper (making wildlife scouting a real labor/cash decision) or document the exemption in the tool description and remove `noise_multiplier` from `TOOL_ARG_KEYS_BY_NAME` (or apply it to `wildlifeObservation`).

**Regression scenarios:**

- Positive: an agent over its owner-hour budget receives the same hour gate as `scout_field`; a valid `noise_multiplier` (0.5–2) widens/narrows the observation band without changing the hidden truth.
- Negative: `noise_multiplier: 5` clamps to 2; a negative or non-finite value falls back to 1.

### VP-62-5 — Low — install response `controlId` is the record id, not the profile id

**Evidence (source-verified):**

- `installWildlifeControl` returns `data: { controlId: control.id, ... }` where `control.id` is `WC-###`; the registry handler spreads `result.data` after its own `controlId` (the requested profile id), so the response's `controlId` becomes `WC-###`.
- `get_wildlife_status` exposes both `id` (`WC-###`) and `controlId` (profile id), so the vocabulary differs by tool.

**Fix:** rename the engine response field to `recordId` (or `installedControlId`) and keep `controlId` = requested profile id in the install result, matching the status tool and the request.

**Regression scenarios:**

- Positive: install `deer_fence` → response `controlId: 'deer_fence'`, `recordId: 'WC-001'`; status returns the same pairing for that record.
- Negative: a duplicate install of the same profile is refused, so the pairing cannot be ambiguous among live records.

### VP-62-6 — Low — wildlife record ids can be reissued after pruning

**Evidence (source-verified):**

- `recordWildlifeObservation` and `installWildlifeControl` mint ids with `uniquePrefixedId('WS'|'WC', taken)` over live records across fields; observations older than 30 days are pruned on write and expired controls are pruned on install.
- `assertCropAnimalCareState` (`src/farmbench/engine/state/invariants-extra.ts`) caps counts and validates fields but does not require globally unique ids; no monotonic high-water mark is persisted for these prefixes (contrast with `nextSequenceAfter` used by other seams).

**Fix:** persist `wildlifeRecordSequence` (or reuse a field-level high-water mark) and mint ids through `nextSequenceAfter`, or add global uniqueness to the invariant so a pruned id cannot be minted again.

**Regression scenarios:**

- Positive: scout, advance 31 days, scout again → new record id is strictly greater than the pruned one.
- Negative: a hand-edited state reusing a prior `WS-` id fails `assertStateInvariants`.

### VP-62-7 — Low — `MAX_WILDLIFE_CONTROLS_PER_FIELD` is unreachable

**Evidence (source-verified):**

- There are exactly four `WILDLIFE_CONTROLS` profiles. `installWildlifeControl` prunes expired controls, refuses a duplicate live `controlId`, then checks `controls.length >= 4`. With four distinct live controls installed, the only fourth-plus install is a duplicate (refused earlier), so `RECORD_CAP_EXCEEDED` cannot occur.
- `wildlifeControlStatus` marks `expired` after persistence, but expired controls are pruned on the next install, keeping the live set ≤ 4.

**Fix:** either allow multiple installations of the same profile (drop the duplicate check, cap by count) or remove the unreachable cap check and document that the four-profile catalogue is the effective cap. Whichever is chosen, the invariant and the handler must agree.

**Regression scenarios:**

- Positive: install all four profiles on a field and a fifth attempt returns a specific, documented outcome (duplicate code or cap code, matching the chosen rule).
- Negative: an expired control frees its slot and the same profile can be reinstalled after expiry.

## Notes (not ranked as findings)

- **No crop-stage weighting.** Wildlife damage is a flat multiplier gated by the planted stand and run-day windows; the prompt's "stage-weighted damage" is not implemented (stage enters only the generic pest-profile path). If stage weighting is intended, add a stage band in `wildlifeFieldFactor`; as written it is a design gap, not a broken symbol.
- **Scouting rate.** The 12-record cap combined with the 30-day prune means 12 fresh records can lock out further paid scouting for about 18 days; if weekly scouting is intended this is a soft ceiling rather than a bug.
- **Same-day re-scout** returns the same deterministic values and charges again; if repeated visits should add information, add a visit index to the noise coordinate.
- **Exported helper with no production caller:** `wildlifeControlSuppressionForSpecies` (legacy alias, `src/farmbench/engine/wildlife.ts`) and `observedWildlifePressure` (used only inside `wildlife.ts`) — check `knip` before removal.
