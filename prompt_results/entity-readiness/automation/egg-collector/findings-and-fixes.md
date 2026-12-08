# Findings and fixes - egg collector

No runtime probe was run.

| ID | Severity | One line |
|---|---|---|
| EG-F01 | Medium | Automated egg lot is always grade A (or contaminated); shell-quality grade is bypassed |
| EG-F02 | Low | Automated egg lot carries no `origin`/herd traceability stamp |

## EG-F01 - Shell-quality grade bypass (Medium)

- Where: `src/farmbench/engine/automation-effects.ts#autoEggCollection` sets `grade: contaminated ? 'contaminated' : 'A'`, while the manual path uses `eggLotGrade(herd, state)` (`src/farmbench/tools/livestock/registry-livestock.ts`) which returns `B` when the laying flock's shell quality is below 80 and distinguishes `free-range A`.
- Impact: a flock with poor shell quality (a real persisted state that the manual path prices down) books premium-grade eggs through the collector. Sale still applies `eggShellQualityMultiplier` from the lot grade, so the automation is strictly more valuable than the manual collect for the same flock - an economic asymmetry.
- Fix: compute the grade with the same `eggLotGrade` authority (extract it to the engine if the tool layer owns it), and keep the contamination/quarantine override.
- Positive regression: shell quality 70 -> auto lot grade `B` with the same price multiplier as a manual lot.
- Negative regression: healthy shell quality 96 -> `A`/`free-range A` exactly as manual.

Re-verified: `src/farmbench/engine/automation-effects.ts:227-243` (auto lot) vs `src/farmbench/tools/livestock/registry-livestock.ts:1135-1156,1958-1973` (manual grade) (source-verified).

Corrected scope: the sale path applies `eggShellQualityMultiplier(state)` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:225-274,557-558`), which already prices the live flock's shell quality and any stored lot grade, and separately applies `gradeMultiplier(lot.grade)` (`:559-583`). The automated lot is therefore not fully unpriced for poor shells - it loses the extra lot-label discount a manual `B` lot carries. The `free-range A` label is informational only (0 discount in `src/farmbench/engine/grade-discounts.ts:37`), so the priced asymmetry is the B/C discount, real but narrower than "premium-grade eggs" implies.

Improved fix: move the shell/housing grade computation into a shared engine helper (it currently lives only in the tool layer at `registry-livestock.ts#eggLotGrade`) and call it from both `autoEggCollection` and `collectLivestock`; keep the contamination/quarantine override. Positive regression: shell quality 70 -> auto and manual lots both grade `B` and settle at the same multiplier. Negative regression: shell quality 96 in range housing -> both `free-range A`.

## EG-F02 - Missing origin stamp (Low)

- Where: same lot constructor: manual lots carry `origin: { herdId, day, yearIndex }`; the automated lot does not.
- Impact: traceability (recall, food-safety source) is weaker for automated lots.
- Fix: stamp `origin` with the contributing herd ids (or a synthetic `AUTO-EGG` origin naming the day's herds).
- Positive regression: an automated lot can be traced to its herd(s) like a manual lot.
- Negative regression: no change to quantities or value.

Re-verified: automated lot at `src/farmbench/engine/automation-effects.ts:227-243` has no `origin`; manual lot stamps `origin: { herdId, day, yearIndex }` at `src/farmbench/tools/livestock/registry-livestock.ts:1988-1992` (source-verified).

## New findings (enhancement pass)

### NEW-01 (Medium) - The shared `AUTO-EGG-<year>-<day>` lot id makes a second collector a no-op

- Evidence class: source-verified.
- Where: `src/farmbench/engine/automation-effects.ts#autoEggCollection` lines 171-174 (`lotId = AUTO-EGG-${clock.yearIndex}-${clock.day}`; if any lot with that id exists, return unchanged).
- Why: assets run sequentially in one Night pass (`src/farmbench/engine/automation.ts:745-783`), so with two collectors linked to two layer herds the first creates the day's lot and the second sees the id and returns `{ state, notes: [] }`. The second herd's eggs are not collected that night and stay on the floor to degrade; the second asset also reports `applied: false` and skips wear. The guard is meant to stop double production from one house, not to serialize different houses.
- Fix: scope the id to the asset/herd (`AUTO-EGG-${linkedId ?? 'all'}-${year}-${day}`) or merge into the existing lot (quantity/value add, grade = worst, contamination OR). Positive regression: two collectors on two layer herds in one Night -> both herds' `productUnits` fall and both lots exist (or one merged lot holds the sum). Negative regression: one collector still creates exactly one lot and a second run in the same day is still a no-op.

### NEW-02 (Medium) - An unlinked collector ignores the rule's herd scope and collects from every layer herd

- Evidence class: source-verified.
- Where: `src/farmbench/engine/automation.ts:730-738` passes only the asset to `executeAutomationAsset`; `src/farmbench/engine/automation-effects.ts#scopedHerds` lines 63-73 filters only by the asset's `linkedId`; `buyAutomationAsset` requires `linkedId` only for `auto_feeder` (`src/farmbench/engine/automation-assets.ts:154-156`); the tool description says rules are scoped to one herd (`src/farmbench/tools/registry/operations.ts:366`).
- Why: an egg collector bought without `linkedId` (allowed) and bound to a rule naming herd A still collects from every layer herd, because the rule's `herdId` selects the asset but is never passed to the effect. The same mechanism lets an unlinked scraper clean every pen. Hidden scope: the agent believes it acted on one herd.
- Fix: pass the rule's `herdId`/`fieldId` into `applyAutomationEffect` as a scope (preferring it over or intersecting with `asset.linkedId`), or require a `linkedId` at purchase for herd-scoped asset kinds. Positive regression: rule on herd A with an unlinked collector -> only herd A's `productUnits` change. Negative regression: a collector explicitly linked to herd B still collects only B.
- Shared: same mechanism as the auto-scraper report's rule-scope note; fix once in the Night caller.

## Enhancement pass summary

Counts: **1 confirmed / 1 corrected / 0 invalidated / 2 new**.

| Disposition | Item |
|---|---|
| Confirmed | EG-F02 (missing origin) |
| Corrected | EG-F01 - mechanism confirmed, but the sale multiplier already includes live flock shell quality; improved fix extracts the grade authority to the engine |
| Invalidated | none |
| New | NEW-01 shared daily egg-lot id, NEW-02 rule herd scope ignored by an unlinked asset |
