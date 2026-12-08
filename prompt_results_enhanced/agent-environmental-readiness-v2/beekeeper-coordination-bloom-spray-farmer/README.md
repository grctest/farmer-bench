# Beekeeper-coordination-bloom-spray farmer - enhanced audit

Scope: re-verified the original coordination-lens audit (bloom spray legality -> off-target drift -> colony poisoning -> pollinator notices -> standing/fee fallout -> bee-hazard yield) against current `src/farmbench`, using the prompt's seven-stage checklist. Runtime was not re-probed; fixed setup for a future probe: seed 42, current ruleset, "standard diversified farm", 365 days.

Original verdict: **Partially functional**. Enhanced verdict: **Partially functional** (unchanged).

Counts: confirmed 4, corrected 1, invalidated 0, new 2.

Top 3 issues in this area:

1. **NEW-BK-01 (Medium)** - in the nightly drift path `coordinated` is checked against `targetFieldId = seam?.fieldId ?? sprayFieldId` (`bees.ts:1110-1114`): a notice filed for the field actually being sprayed does not protect a colony seamed to another field, while a notice on the hive's field protects a spray elsewhere.
2. **F36-04 (Medium, re-graded from Low)** - `pollinatorNoticeActive` matches only `fieldId` + date (`sprayer-hygiene.ts:867-883`) and the recorded `apiaryId` is never read anywhere, so one notice shields every colony on the field.
3. **F36-01 (Medium)** - `beeHazardYieldFactor` is a flat boolean returning 0.88 (`crop-quality.ts:2036-2042`), passed only booleans at `crop-completion-harvest.ts:1090-1099`.
