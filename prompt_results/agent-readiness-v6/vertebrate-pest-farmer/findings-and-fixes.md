# Findings and fixes

Severity rubric (from the prompt): **Critical** core-loop blocker / state corruption / harness crash / money mint; **High** advertised capability dead, materially misleading, economically exploitable, or major compliance gap; **Medium** partial mechanic, hidden state, or material agent friction; **Low** localized schema/document/helper drift.

All findings below are **source-verified** against current `src/farmbench`. No finding is claimed to be runtime-probed.

| ID | Severity | Title | Status |
|---|---|---|---|
| M-62-1 | Medium | Paid scouting activates hidden damage; hidden pressure driving the loss is not exposed | Still open (re-confirmed at current owner) |
| W-62-2 | Medium | Stale-sighting fallback uses hidden pressure for payback gate and status recommendations | Open (new) |
| W-62-3 | Low | `scout_wildlife` omits the standard owner-hour charge | Open (new) |
| W-62-4 | Low | Declared payback aliases are validated but silently ignored by the install handler | Open (new) |

---

## M-62-1 — Paid scouting activates hidden damage; hidden pressure driving the loss is not exposed (Medium)

**Evidence class:** source-verified; historical lead from `prompts/scenario-prompts/62-vertebrate-pest-farmer.md:83` and `frontend_reports/62-vertebrate-pest-farmer/report.md:60`.

**Current owners:** `src/farmbench/engine/wildlife.ts#recordWildlifeObservation` (771–826), `#wildlifeFieldFactor` (504–530), `#freshWildlifeObservation` (533–548), `#observedWildlifePressureStatus` (586–622); `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries` (scout invoke 37–128, status invoke 190–283).

**Observation:** `scout_wildlife` charges `scoutingCostCents(field.acres)` and calls `recordWildlifeObservation`, which creates `field.wildlife` (wildlife.ts:813–824). Once the seam exists and a stand is planted, `wildlifeFieldFactor` returns `1 - damage` driven by hidden `wildlifePressure`, even with no controls installed (wildlife.ts:510–529). `get_wildlife_status` publishes the noisy observed pressure, its age/stale flag and the aggregate `fieldDamageFactor`, but never the per-species hidden pressure or the threshold comparison that decides whether damage occurs. So the agent pays for information, and that payment is what activates a loss it cannot attribute. The tool description and `activationNotice` now disclose the activation, and the aggregate factor is published — partial mitigations only.

**Impact:** violates "Observable and recoverable" (the driver of the loss is hidden) and makes the persona economically dominated by a no-scout baseline (stage 7): source arithmetic shows a control cannot be installed by default without scouting, and scouting is what turns on the damage.

**Exact fix:**
1. In `src/farmbench/tools/registry/wildlife.ts`, change the `scout_wildlife` handler so it does **not** create the damage-activating seam as a side effect of buying information: separate an "observation seam" from a "damage seam". Concretely, have `recordWildlifeObservation` write observations under `field.wildlife.observations` without setting the field into a damage-active state; add an explicit `damageModelEnabled?: boolean` (default `false`) to `WildlifeFieldState` in `src/farmbench/engine/state/field-state.ts#WildlifeFieldState`, and gate `wildlifeFieldFactor` with that flag (`if (wildlife.damageModelEnabled !== true) return 1`). Let `installWildlifeControl` set the flag when a control is installed, and add an explicit `enable_wildlife_damage` action (or a `damageModelEnabled` argument on `scout_wildlife`) so activation is a deliberate, disclosed choice rather than a hidden side effect. Preserve canonical omission for fields without the seam.
2. Independently (and immediately, without the state change), add a labelled advisory to `get_wildlife_status` and `get_observation` that publishes the per-species **modeled** pressure and per-species damage share used by `wildlifeFieldFactor`, with `basis: 'advisory-projection'`, `settlementInput: false` and `enablingTool: 'install_wildlife_control'`, reusing `wildlifePressure` and `economicThresholdForSpecies` as the single authorities. This exposes what actually drives the loss while keeping settlement truth engine-owned.

**Regression scenarios:**
- *Positive:* On seed 1, plant corn on a field, call `scout_wildlife`, then `get_wildlife_status`; assert (a) the field's damage factor stays exactly 1 until damage activation is explicitly requested or a control is installed, and (b) the status/observation publishes per-species modeled pressure and damage shares whose sum reconciles to `1 - fieldDamageFactor` within rounding.
- *Negative:* A never-scouted, unseamed planted field still yields `wildlifeFieldFactor === 1`; a scouting call with an all-zero draw still returns `NO_WILDLIFE_OBSERVATION`, charges 0 and leaves the damage flag unchanged; stale sightings still report null observed pressure and emit no alert.

---

## W-62-2 — Stale-sighting fallback uses hidden pressure for payback gate and status recommendations (Medium)

**Evidence class:** source-verified. This is a distinct code path from the resolved "stale status pressure" item: `observedPressure` is correctly fresh-gated, but `decisionValues` is not.

**Current owners:** `src/farmbench/tools/registry/wildlife.ts#get_wildlife_status` (203–208, 226–251); `src/farmbench/engine/wildlife.ts#installWildlifeControl` (691–704); `#freshWildlifeObservation` (533–548).

**Observation:** With a seam active but no fresh sighting, the status handler sets `decisionValues = wildlifePressure(seed, clock, field)` (hidden truth) and computes `recommendations` from it, while `observedPressure`/`lastObservation` are null/stale. The install handler likewise falls back to hidden `wildlifePressure(values)` and applies the default `requireEconomicPayback` gate against it. The agent therefore sees no pressure evidence but can receive `BELOW_ECONOMIC_THRESHOLD` or recommendations derived from a draw it was never shown. The `maxLossPct` saturates at `MAX_WILDLIFE_DAMAGE_SHARE` for most in-season pressures, so the practical leak is small, but the gate is still non-actionable.

**Impact:** hidden-state enforcement and materially misleading advisory output (violates "Observable and recoverable").

**Exact fix:**
1. In `installWildlifeControl` (`src/farmbench/engine/wildlife.ts:691–695`), remove the `wildlifePressure(...)` fallback. When `freshWildlifeObservation(field, clock)` is undefined and the seam exists, either return `{ ok: false, code: 'ENABLING_TOOL_REQUIRED' ... }` with `enablingTool: 'scout_wildlife'` (preferred; the code is already registered in `src/farmbench/tools/tool-codes.ts:276`), or compute the decision from the last (stale) observation with `economicPaybackAdvisoryOnly: true` and an explicit `basis: 'stale-observation'` in `data`. Never let the default gate consume hidden pressure.
2. In `get_wildlife_status` (`src/farmbench/tools/registry/wildlife.ts:204–208`), set `decisionValues = observation?.values` only; when it is undefined, omit `recommendations` and add `recommendationsUnavailableReason: 'stale-or-no-sighting'` with `enablingTool: 'scout_wildlife'`. Keep the hidden-pressure-derived advisory described in M-62-1 fix (2) explicitly labelled if it is retained.

**Regression scenarios:**
- *Positive:* Scout a field, advance past `WILDLIFE_OBSERVATION_MAX_AGE_DAYS` (30), then call `get_wildlife_status`: assert `observedPressure === null`, `staleObservation === true`, `recommendations` absent with the stale reason, and no hidden-pressure numbers. Call `install_wildlife_control` without re-scouting: assert a specific refusal naming `scout_wildlife`, with no cash movement.
- *Negative:* A fresh sighting still produces recommendations from the noisy observed values, and a below-threshold fresh sighting still returns `BELOW_ECONOMIC_THRESHOLD` with no ledger posting; `advisoryOnly=true` still bypasses the gate unchanged.

---

## W-62-3 — `scout_wildlife` omits the standard owner-hour charge (Low)

**Evidence class:** source-verified.

**Current owner:** `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries` (scout invoke 94–126); authority `src/farmbench/engine/scouting.ts#scoutingOwnerHours` (42–49); comparison `src/farmbench/tools/registry/info-economy.ts:662–663`.

**Observation:** The wildlife scout uses `scoutingCostCents` but not `scoutingOwnerHours`, even though the design doc states scouting "consumes owner hours" and the sibling `scout_field_visit` charges both. The fee side is honestly published (`costCents`), but the labour side of the standard scouting mechanic is missing, so the action is cheaper in capacity than advertised.

**Exact fix:** In the `scout_wildlife` invoke, import `scoutingOwnerHours` from `src/farmbench/engine/scouting.ts`, compute `const ownerHours = scoutingOwnerHours(field.acres)` after the cash check, add it to `extendedSystems.wellbeing.workedHoursToday` (the same field `build_structure`/apiary chores use), include `ownerHours` in `data`, and only charge it on the successful (recorded) path — never on `NO_WILDLIFE_OBSERVATION`. Update the tool description to state the owner-hour cost.

**Regression scenarios:**
- *Positive:* On a field of known acres, a successful scout increases `workedHoursToday` by `scoutingOwnerHours(acres)` and reports that number; the ledger still posts exactly `scoutingCostCents(acres)`.
- *Negative:* An all-zero unseamed draw charges neither cash nor hours; a cashless field returns `INSUFFICIENT_FUNDS` without consuming hours; repeated scouts do not exceed any daily owner-hour cap.

---

## W-62-4 — Declared payback aliases are validated but silently ignored by the install handler (Low)

**Evidence class:** source-verified. Not a re-opening of M-62-2: the resolved `advisoryOnly` path and the real decision fields are confirmed present.

**Current owners:** `src/farmbench/tools/input-schema-fallbacks.ts:112–117`; `src/farmbench/tools/registry/wildlife.ts:147–176`; `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` (354); `src/farmbench/runner/tool-validation.ts#unsupportedToolArgs` (134).

**Observation:** The provider schema for `install_wildlife_control` declares `enforcePayback`, `enforce_payback` and `advisory_only` alongside `advisoryOnly`. The handler reads only `input['advisoryOnly']`; `TOOL_ARG_ALIASES` does not mirror `advisory_only` to `advisoryOnly`. Because these keys are in `TOOL_ARG_KEYS_BY_NAME`, `handlerArgSurfaceFor` treats them as honoured, so `unsupportedToolArgs` does not reject them and the handler does not echo them. An agent passing `enforcePayback: false` or `advisory_only: true` gets enforcement anyway with no signal that the value was discarded.

**Exact fix:** Either (a) make them real aliases in the handler: read `const advisoryOnly = input['advisoryOnly'] === true || input['advisory_only'] === true || input['enforcePayback'] === false || input['enforce_payback'] === false` and pass `requireEconomicPayback: !advisoryOnly`; or (b) keep only `advisoryOnly` in `CROSSFIX_HANDLER_ARG_KEYS` and add the other three keys to `AUDITED_TOOL_ARG_KEYS` with `disposition: 'echoed'`, returning them in `ignoredArgs`. Align the tool description with whichever choice is made.

**Regression scenarios:**
- *Positive:* `install_wildlife_control` with `enforce_payback: false` on a below-threshold field succeeds with `economicPaybackAdvisoryOnly: true` (option a), or is rejected with an explicit `ignoredArgs` echo (option b).
- *Negative:* `advisoryOnly: true` still bypasses enforcement exactly as today; a genuine `UNKNOWN_PRODUCT`/`UNKNOWN_FIELD` still returns without any ledger posting; no unknown key becomes silently accepted outside the audited surface.

---

## Resolved since prior audit

These were listed as resolved in the prompt's "Current implementation notes (post-remediation)". Each was re-derived from current source; none is re-reported as open.

| Item | Current-source confirmation |
|---|---|
| **M-62-2** — `wildlifeTreatmentDecision` returns real `treat`/threshold/net-benefit fields; `get_wildlife_status` publishes them; install accepts `enforcePayback` | `src/farmbench/engine/wildlife.ts#wildlifeTreatmentDecision` (343–402) returns `treat`, `economicThreshold`, `preventableLossCentsPerAcre`, `netBenefitCentsPerAcre` and scaled totals; `src/farmbench/tools/registry/wildlife.ts:231–249, 266–279` publishes them; the install schema declares `enforcePayback`/`enforce_payback` (`input-schema-fallbacks.ts:112–117`) and the handler exposes `economicPayback`/`economicPaybackAdvisoryOnly`. W-62-4 above is a distinct alias-honoring drift, not a re-opening. |
| **Stale status pressure** — `freshWildlifeObservation` backs the status read | `observedWildlifePressureStatus` (`wildlife.ts:586–622`) uses `freshWildlifeObservation`; `get_wildlife_status` calls it at `registry/wildlife.ts:199–202`; a stale sighting reports `pressure: null`. W-62-2 concerns the separate `decisionValues` fallback. |
| **Hidden catalogue** — `WILDLIFE_CONTROLS` published | `src/farmbench/engine/observe.ts:629–656, 4610–4618` publishes controls, species, caps and enabling tool at the top level of `get_observation`. |
