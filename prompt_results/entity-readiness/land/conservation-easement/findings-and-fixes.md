# Findings and fixes — conservation easement

Re-derived from the current working-tree `src/` on 2026-12-18. Severity: Critical > High > Medium > Low. Every finding carries an exact file/symbol fix and a positive and negative regression scenario. No source, test, catalog, config or `lat.md/` file was modified.

## CE-06 — High [source-verified] — partial-acre enrollment does not remove acres from cropping

- **Where:** `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise:276-292` sets `enterpriseUse` only when committed acres leave `croppingAcresForLandEnterprise(...) <= 0`. The standard plant handler `src/farmbench/tools/registry-work-order-planting.ts:678-688` gates only on `field.enterpriseUse`, and `:942-949` requires `acres === field.acres`. The croppable-acre gate `src/farmbench/engine/zone-fanout.ts#rejectOversizedCroppingOrder:33-54` runs only when a `croppingAcresField` is passed, but its external callers `planPlantFanout` (`registry-work-order-planting.ts:1946`) and `planHarvestFanout` (`registry-work-order-harvest.ts:700`) never pass it.
- **Why:** a 40-of-100-acre easement pays 40 acres of rent yet the whole 100-acre field can still be planted and harvested in the default (standard, non-zoned) ruleset — the core promise "enrolling acreage really removes it from cropping" fails and the enrolled acres are double-used.
- **Fix:** in `enrollLandEnterprise`, set `field.enterpriseUse` (or a dedicated `landEnterpriseCommittedAcres` marker consumed by all field-work gates) whenever `enrolledAcres > 0`, not only on full commitment; and thread `field` as `croppingAcresField` into `planPlantFanout` and `planHarvestFanout` at the two call sites so `rejectOversizedCroppingOrder` becomes live for both plant and harvest in every ruleset. Update `registry-work-order-planting.ts:942-949` to accept `acres <= croppingAcresForLandEnterprise(field)` rather than demanding full field area.
- **Positive regression:** enroll 40 of 100 acres, then request a 100-acre plant → `ACRES_EXCEED_CROPPABLE` with `enablingTool: 'terminate_land_enterprise'`; a 60-acre plant succeeds and only 60 acres develop.
- **Negative regression:** a 100-acre field with no enrollment still plants its full area; a fully enrolled field still refuses planting as today.

## CE-03 — Medium [source-verified] — `paymentDueDay` is published but never honoured

- **Where:** `src/farmbench/engine/land-enterprises.ts:67` (`paymentDueDay: 30`) and `#publishedLandEnterpriseBands:100` publish the day; `enrollLandEnterprise:233-236,258-275` posts at enrollment; `advanceLandEnterpriseNight:548-654` (called at `events.ts:1234`) never references `paymentDueDay`.
- **Why:** an agent reading the published band sees a day-30 payment that never occurs. The `paymentAuthority: 'enrollment'` label (`:101`) is honest and mitigates deception, but the documented day remains inert.
- **Fix:** either add a Night payment pass keyed to persisted `enrollment.paymentDueDay` with a once-key (and stop paying at enrollment, retaining the accrued receivable until due), or remove `paymentDueDay` from the catalog and published bands so the surface documents enrollment-time payment only.
- **Positive regression:** enrolling on day 1 with `paymentDueDay: 30` posts nothing until the day-30 Night, then posts exactly once.
- **Negative regression:** terminating before the due day posts no payment and still applies the published clawback; a second Night on day 30 does not repost.

## CE-04 — Medium [source-verified] — enrollment does not refuse a standing crop

- **Where:** `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise:230-232` checks `field.enterpriseUse` but not `field.cropStand`. No harvest gate is keyed to enrollment (`src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`; `src/farmbench/tools/registry-work-order-harvest.ts:700` calls `planHarvestFanout` with no croppable-acre field).
- **Why:** acres enter the easement while a crop is still growing; the stand is stranded (development skipped once fully committed) or double-used (harvested while rent is paid), which is not the documented "take a field out of crop production".
- **Fix:** add `if (profile.restrictsCropping && field.cropStand !== undefined) return { ok: false, code: 'FIELD_OCCUPIED' };` in `enrollLandEnterprise` beside the `enterpriseUse` guard, and make the harvest work-order path honour `enterpriseUse`/`enrolledAcres` so a committed field cannot settle a pre-existing stand.
- **Positive regression:** a field with a growing `cropStand` cannot enroll (`FIELD_OCCUPIED`); a fallow field enrolls normally.
- **Negative regression:** re-enrollment after harvest succeeds; a hunting lease (`restrictsCropping: false`) is unaffected.

## CE-07 — Low [source-verified] — enrollment tool schema has no declared required arguments

- **Where:** `src/farmbench/tools/registry.ts#withRequiredArgs:738-745` returns the schema unchanged when a tool has neither `REQUIRED_TOOL_ARGS` nor `CONDITIONAL_REQUIRED_TOOL_ARGS`; `enroll_land_enterprise` has no entry there. Its properties come from `src/farmbench/tools/input-schema-fallbacks.json` (`fieldId`, `field_id`, `acres`, `kind`) with no `required` group. The dated `docs/reference/tools/operations-9.json:746-821` shows a broader, stale key set and no `required`.
- **Why:** the tool can be invoked without `fieldId`/`kind`/`acres`, producing a domain refusal instead of a schema-level rejection; "complete schemas" is only partially met.
- **Fix:** register `enroll_land_enterprise` in `REQUIRED_TOOL_ARGS` (or `CONDITIONAL_REQUIRED_TOOL_ARGS`) with alias groups `['fieldId','field_id']`, `['kind']`, `['acres']` so `withRequiredArgs` emits an `anyOf`/`required` constraint; regenerate the tool manifest.
- **Positive regression:** the published input schema lists `fieldId`/`field_id`, `kind`, `acres` as required; a call omitting `kind` is rejected at schema validation.
- **Negative regression:** a valid call with `field_id` and `kind` and `acres` still dispatches; read-only tools keep their current schemas.

## CE-05 — Not verifiable — economics not evidenced

- **Where:** no runtime probe was authorized. The 6,500¢/acre band and the proration are source facts, but no fixed-seed dispatcher run establishes honest returns, and CE-06's double-use is a source-level economic leak.
- **Fix (to close, not performed here):** run a fixed-seed (seed 3), standard-ruleset, 365-day dispatcher probe with a careful enroll → honour-duty → year-boundary scenario and a paired control, and publish the NAV/cash delta; only then grade economics.
- **Positive regression:** careful easement scenario shows a one-time payment net of any clawback and a positive or neutral NAV delta versus control.
- **Negative regression:** a neglect scenario shows the documented 20% clawback and no NAV gain from prorated acres.

## Resolved since prior audit

- **CE-01 (Critical) — RESOLVED [source-verified].** The prior "enroll → terminate → re-enroll in one year mints 80% of the payment each time" path is closed. `land-enterprises.ts#LandEnterpriseCycle:141-148` is persisted on termination (`:395-402,466-470`), and `enrollLandEnterprise:218-229` refuses a second enrollment on the same field in the same crop year. The enrollment record cap no longer gates this; the cycle guard does.
- **CE-02 (High) — RESOLVED [source-verified].** The prior "payment counted in cash and again in NAV" path is closed. `scoring.ts:824` computes `landEnterpriseNavBucket(state).valueCents`, `:947,997` expose `landEnterpriseReceivable` in the breakdown, but the NAV `total` (`:949-971`) excludes it, with an explicit non-double-count comment (`:1004-1007`).
- **Prior Stage 1/5 claims re-checked:** LAND_ENTERPRISES pricing, duty day, duplicate/acre guards, unique id, one ledger posting per enrollment, 20% clawback, duty breach and Night wiring (`events.ts:1234`) are all still present and live; they are not re-reported as open.
- **Note on prompt caveats:** the prompt's "Remaining caveat" list names CE-01..CE-05; current source no longer supports CE-01 and CE-02 as open. This re-audit adds CE-06 (High) and CE-07 (Low) from current source.
