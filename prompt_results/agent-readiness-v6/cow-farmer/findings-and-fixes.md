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

---

## COW-A — Dry-off alert fires 60 days after milk production has already stopped

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/observe-alerts.ts:1728` calls `shouldDryOff(herd.lactationDay)` (default `dryPeriodDays = 0` ⇒ 305) while the production path uses `engine/calibrated-livestock.ts#dairyDryOffDue` (245 = 305 − 60) at `engine/livestock-tick-helpers.ts:511` and `engine/livestock-tick.ts:1073`.
- **Why:** Milk yield is forced to zero at day 245, but the agent is not told to dry off until day 305. For 60 days the agent sees zero milk with no actionable alert, and `shouldDryOff(day)` also disagrees with `dairyDryOffDue(day)` at the same day.
- **Fix:** Call `dairyDryOffDue(herd.lactationDay)` in the alert (or `shouldDryOff(herd.lactationDay, CALIBRATED_DAIRY.dryPeriodDays)` as `engine/livestock-breeding.ts:278` already does), and align the message with the actual cutoff.
- **Positive regression:** At day 245 the dry-off alert appears and yield has just stopped.
- **Negative regression:** At day 244 no dry-off alert appears and yield is still positive.

---

## COW-C — A second lactation curve with no caller

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/dairy-operations.ts#lactationCurveFraction` (`:141-149`).
- **Why:** It is `1 - exp(-5*days/305)` (monotonic toward day 305) and has no caller anywhere in `src/farmbench`; the live curve is `engine/calibrated-livestock.ts#woodLactationYieldLbPerDay`. Keeping a dead, differently-shaped curve invites a future caller to use the wrong one.
- **Fix:** Delete it, or rename to `deprecatedLactationCurveFraction` with a `@deprecated` tag pointing at the Wood curve.
- **Positive regression:** No references remain and the build is clean.
- **Negative regression:** A grep for `lactationCurveFraction` finds only the deprecated alias if kept.

---

## COW-D — Design-doc references in the audit contract point at archived files

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md` are absent; content lives in `latest_plans/archive/`.
- **Why:** Following the prompt literally yields missing reads and risks treating archived status as current truth.
- **Fix:** Restore current versions under `lat.md/` or update the prompt reference list and mark archive copies historical.
- **Positive regression:** Every prompt-named path resolves.
- **Negative regression:** A link checker flags the missing path.
