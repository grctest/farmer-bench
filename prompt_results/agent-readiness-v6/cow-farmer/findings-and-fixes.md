# Findings and fixes — cow farmer

Ranked by severity. Counts: **Critical 0 · High 1 · Medium 1 · Low 2.**

---

## COW-B — Synthetic NMP nitrogen threshold enforcement is disabled

- **Severity:** High
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/manure-management.ts#SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT` (`:86`), surfaced by `#syntheticNmpThresholdEnforcementStatus` (`:453-455`).
- **Why:** The constant is hard-coded `'disabled'` and is the only reference to synthetic-NMP threshold handling in the tree. Manure applications therefore cannot be refused for exceeding the synthetic-nitrogen threshold, which is a major nutrient-management compliance gap. Setback and winter-spread gates *are* enforced (`registry/manure.ts:481,552`; `engine/grazing.ts:679,811`; `engine/manure-storage.ts:998,1038`), so this is a specific hole, not a wholesale absence.
- **Fix:** Implement the threshold check in the `apply_manure`/`manage_manure apply` path (reuse `manureSetbackCheck`'s pattern: a pure assessment + a tool-visible refusal code), flip the constant to `'enforced'`, and keep the disclosure helper in sync. Persist the assessed threshold on the application record for the invariant.
- **Positive regression:** Apply manure above the synthetic-N threshold for the field's crop → refused with a specific code and no nutrient units posted.
- **Negative regression:** An application under the threshold posts normally and the setback/winter gates still behave as before.
- **Re-verified:** `SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT` is still `'disabled'`
  (`manure-management.ts:86`), disclosed at `:82`, `:325` and `:453-455`
  (source-verified). The source comment (`:85`) and
  `lat.md/environmental-systems.md`/`lat.md/compliance-trade.md` say this is
  intentional because no statutory N threshold is modelled. Severity stays
  High only if the compliance model requires such a threshold; if not, it is a
  disclosed limitation. No runtime or legal probe was authorized to settle it.

---

## COW-A (Medium, scope corrected) — Dry-off alert fires 60 days after milk production has already stopped

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/observe-alerts.ts:1728` calls `shouldDryOff(herd.lactationDay)` (default `dryPeriodDays = 0` ⇒ 305) while the production path uses `engine/calibrated-livestock.ts#dairyDryOffDue` (245 = 305 − 60) at `engine/livestock-tick-helpers.ts:511` and `engine/livestock-tick.ts:1073`.
- **Why:** Milk yield is forced to zero at day 245, but the agent is not told to dry off until day 305. For 60 days the agent sees zero milk with no actionable alert, and `shouldDryOff(day)` also disagrees with `dairyDryOffDue(day)` at the same day.
- **Fix:** Call `dairyDryOffDue(herd.lactationDay)` in the alert (or `shouldDryOff(herd.lactationDay, CALIBRATED_DAIRY.dryPeriodDays)` as `engine/livestock-breeding.ts:278` already does), and align the message with the actual cutoff.
- **Positive regression:** At day 245 the dry-off alert appears and yield has just stopped.
- **Negative regression:** At day 244 no dry-off alert appears and yield is still positive.
- **Corrected scope:** the thresholds still disagree (`shouldDryOff` default 305 at
  `dairy-operations.ts:1000-1005` versus `dairyDryOffDue` 245 at
  `calibrated-livestock.ts:318-327`; alert at `observe-alerts.ts:1728`;
  production zero at `livestock-tick-helpers.ts:511`), but the Night tick does
  emit a `DRY_OFF` notice at day 245 (`livestock-tick.ts:1072-1088`). The defect
  is therefore a late/duplicate actionable alert, not 60 days of silence.
  Also, `livestock-breeding.ts:275-281` holds the lactation clock at 245 for
  unbred dry cows, so for those the 305-day alert never fires at all
  (source-verified).

---

## COW-C — A second lactation curve with no caller

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/dairy-operations.ts#lactationCurveFraction` (`:141-149`).
- **Why:** It is `1 - exp(-5*days/305)` (monotonic toward day 305) and has no caller anywhere in `src/farmbench`; the live curve is `engine/calibrated-livestock.ts#woodLactationYieldLbPerDay`. Keeping a dead, differently-shaped curve invites a future caller to use the wrong one.
- **Fix:** Delete it, or rename to `deprecatedLactationCurveFraction` with a `@deprecated` tag pointing at the Wood curve.
- **Positive regression:** No references remain and the build is clean.
- **Negative regression:** A grep for `lactationCurveFraction` finds only the deprecated alias if kept.
- **Re-verified:** exactly one occurrence remains, the definition at
  `dairy-operations.ts:141` (source-verified). Still Low.

---

## COW-D — Design-doc references in the audit contract point at archived files

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md` are absent; content lives in `latest_plans/archive/`.
- **Why:** Following the prompt literally yields missing reads and risks treating archived status as current truth.
- **Fix:** Restore current versions under `lat.md/` or update the prompt reference list and mark archive copies historical.
- **Positive regression:** Every prompt-named path resolves.
- **Negative regression:** A link checker flags the missing path.
- **Re-verified:** the four docs are still absent from `lat.md/`;
  `latest_plans/archive/` holds `agent-readiness.md`, `remediation-state.md` and
  related plan files (source-verified). Still Low.

## Enhancement pass summary

| ID | Disposition | Evidence |
| --- | --- | --- |
| COW-B | Confirmed (High, severity depends on compliance model) | `manure-management.ts:82,86,325,453-455` |
| COW-A | Corrected (Medium; scope) | `observe-alerts.ts:1728`; `dairy-operations.ts:1000-1005`; `calibrated-livestock.ts:318-327`; `livestock-tick.ts:1072-1088`; `livestock-breeding.ts:275-281` |
| COW-C | Confirmed (Low) | `dairy-operations.ts:141` (only occurrence) |
| COW-D | Confirmed (Low) | `lat.md/*.md` glob; `latest_plans/archive/` |

Counts: 3 confirmed, 1 corrected, 0 invalidated, 0 new. COW-A's fix is valid as
written; COW-B's fix should first decide whether the modelled jurisdiction
requires the threshold, otherwise it implements a rule the design docs say does
not exist.
