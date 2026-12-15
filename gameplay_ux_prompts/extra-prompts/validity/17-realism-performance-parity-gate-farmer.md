# Realism performance parity gate - gameplay UX prompt

> Adapted from `prompts/extra-prompts/validity/17-realism-performance-parity-gate-farmer.md`. Focus: the Guided Farm / evidence experience of seeing that realism stays inside its performance budget without changing the `standard` run.

## Player fantasy

You are the keeper of the "same farm, richer world" promise. Realism may add detail, but the standard run must keep its hash and its net asset value, the fast path must equal the careful one, and the budget must be met by real work - not by quietly dropping a constraint. You get to compare both rulesets at one seed and catch the difference.

## Goals

- **Prove ruleset parity:** enabling zones and grid leaves the canonical hash and opening/final NAV unchanged for `standard`.
- **Prove worker equivalence:** `workers: 0` and `workers: 1` produce bit-identical state.
- **Cover the budgets:** performance budgets and p95 baselines cover the realism-heavy labelled cases; unlabelled cases are skipped, never invented.
- **Detect regressions:** a budget or profile comparison actually flags one when realism domains activate.
- **Keep the evidence:** the profile carries platform and CPU metadata, before/after p95 and a hash-parity proof.
- **Refuse silent success:** a budget met by dropping a constraint is a finding, never a pass.

## Where it appears

- **Guided Farm / evidence view:** the Integrity desk's Realism parity card, the run report's Performance section, and the realism entry on the release panel.
- **Manual:** the forms for running `standard` and `realism_v1` at a fixed seed - brief.
- **AI cockpit:** the job detail showing worker mode, state hashes and the budget cases exercised - brief.

## Core loop

1. **Notice** the Realism parity card: hash parity, NAV parity and the budget state.
2. **Open** a labelled case and compare `standard` against `realism_v1`.
3. **Compare** worker modes and their merged state hashes.
4. **Check** the budget and baseline coverage for that case.
5. **Read** the regression state when realism domains activate.
6. **Inspect** the profile artifact for platform, CPU, p95 and the parity proof.
7. **Release** or file a finding - never weaken a gate or edit a golden file to make it pass.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open realism parity | Integrity > Realism | Seed | Parity card and case list |
| Compare rulesets | Parity > Compare | `standard`, `realism_v1` | Canonical hashes and opening/final NAV for both |
| Compare worker modes | Parity > Workers | `workers: 0`, `workers: 1` | State hashes for the inline fallback and sorted merge |
| Inspect a budget case | Case row | Labelled case | Budget, baseline, before/after p95, coverage state |
| Inspect the profile artifact | Parity > Artifact | - | Platform, CPU, p95, hash-parity proof |
| Flag a silent success | Case row > File finding | Case | A finding when a budget passed by dropping a constraint |
| Attempt release | Release > Publish | - | Denied by parity or budget, or released |

- **Ruleset and seed pickers:** `standard` and `realism_v1` as a bounded two-option list, seed defaulted to the current run; the worker mode is a two-option control, not a free number.
- **Case selection:** filing a finding from a case row preselects that case, and every comparison control is read-only or bounded - no golden file path is editable.

## Screens and panels

- **Parity card:** standard hash, realism hash, opening and final NAV for both, and state (identical / changed).
- **Case table:** labelled case, realism domains active, budget, p95 before and after, and state (covered / not covered / skipped - no label).
- **Worker equivalence panel:** `workers: 0` state hash, `workers: 1` state hash and a bit-identical verdict.
- **Profile artifact panel:** platform, CPU, before/after p95, and whether a hash-parity proof is attached.
- **Regression panel:** the case, the budget or baseline it crossed, and whether realism domains were active.
- **Silent-success banner:** "This budget passes with a constraint disabled - that is not an optimisation." with the case linked.
- **Empty state:** "No realism comparison for this seed. Run both rulesets to produce one."

## Feedback and consequences

- **Before commitment:** hash parity, NAV parity and budget state are visible before a release; comparisons are read-only.
- **After commitment:** a mismatch names the field and both values; a regression names the case and the budget crossed.
- **NAV is not enough:** a matching NAV with a changed canonical hash is still a parity failure, and both are shown.
- **Honest unavailable:** an unlabelled case shows "skipped - no label", never an invented p95.
- **Never hide:** a changed hash under realism, missing platform metadata, an unlabelled case with a budget, or a budget that only passes with a constraint disabled.
- **Deal before commitment:** hash parity, NAV parity and the budget state for the case are visible before Release, and a denial repeats the exact field that failed.
- **Receipt:** after a comparison or release the card keeps both hashes, both NAV values and the profile metadata, until dismissed.

## Progression and unlocks

- **New player:** sees "realism: parity / changed" on their run.
- **Mid game:** the case table unlocks after the first realism comparison.
- **Later:** worker equivalence and the profile artifact unlock with the finding workflow.
- **Expert:** profile history across seeds, with parity breaks and regressions marked.

## Failure and recovery

- "Realism changed the standard run hash: 3f2a -> 9c1b." -> A parity failure; compare the rulesets and file it. Never edit the golden file.
- "`workers: 0` and `workers: 1` produced different state." -> That is a finding; both state hashes stay visible.
- "The budget passes but the profile has no platform metadata." -> Evidence is incomplete; the artifact panel says "missing".
- "An unlabelled case has a p95." -> That is a finding; the row should read "skipped - no label".
- No comparison weakens a gate; the run and its evidence stay intact.

## Workers and automation

This feature is about workers: the job view shows the worker mode, the merged state hash and whether the sharded path ran or fell back inline - so "fast" cannot hide a different state.

## Accessibility and comfort

- Keyboard path through the case table and artifact panel; focus returns to the originating row.
- Identical, changed, covered, skipped and regressed states use icon + text, never color alone.
- Times are milliseconds with tabular figures; hashes and NAV values are copyable; tables are the alternative to any chart.
- Reduced motion: no animated comparison bars; values change directly.
- "Ruleset", "parity", "sharded", "inline" and "p95" are explained in a tooltip on first use.
- At 360 px the parity card and case table stack with no horizontal scroll; hashes wrap visually but copy in full, and comparison controls are 44 px.
- Axe clean (no serious/critical) with the artifact panel open; "identical / changed" are words in the accessible name, and NAV values carry their currency and unit.

## Player mental model and learnability

- **Prerequisites:** realism is an optional ruleset; `standard` must stay identical; a sharded path must equal the inline path; a budget is a ceiling.
- **Likely misconception:** "If the run completes, parity holds" or "a passing budget means optimisation." Completing is not equal state - compare hashes and NAV - and a budget can pass by dropping a constraint.
- **First success:** compare `standard` and `realism_v1` at one seed and see identical hashes and NAV.
- **Teaching order:** parity -> worker equivalence -> budget coverage -> regression -> artifact.
- **Safe practice:** comparisons are read-only; no gate is weakened and no golden file is edited.

## Usability risks

- **A changed hash hides behind a matching NAV** - prevention: both fields are shown side by side per ruleset; recovery: open the ruleset diff.
- **A budget passes by dropping a constraint** - prevention: the profile shows which domains were active and which constraints were enabled; recovery: file a finding.
- **An unlabelled case gets an invented number** - prevention: a distinct "skipped - no label" state; recovery: file a finding.
- **`workers: 0` is read as "no workers, no worry"** - prevention: both paths' state hashes are shown with a bit-identical verdict; recovery: compare again.
- **A matching NAV hides a changed hash because only NAV is above the fold** - prevention: both parity rows are shown together with equal weight; recovery: open the ruleset diff.
- **The worker comparison runs the two modes against different seeds** - prevention: the seed is shown on both rows and locked during the comparison; recovery: rerun from the case row.

## Emotional experience and pacing

- **Before:** skepticism - realism sounds free until the hash moves.
- **During:** diligence, with a craftsman's care comparing two worlds that should be the same underneath.
- **After:** confidence when hashes and NAV agree inside budget; sharp concern when they do not.
- **Peak and ending:** the peak is catching a hash change or a constraint-dropped budget; the ending is a proven parity profile or a filed finding.

## Juice and feedback moments

- **Hashes and NAV match** (level 1): the parity rows settle to identical; reduced motion: instant settle; sound: none.
- **Parity break or regression** (level 2): a calm amber card with both values and the case; reduced motion: static card; sound: one low note, opt-in.
- **Realism profile accepted at release** (level 3): a static stamp with the seed and both hashes; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see realism parity, or only operators and researchers?
- How much realism is enough before the performance cost is worth it?
- Must bit-identical state hold forever, or is a documented, bounded difference acceptable?
- What metadata makes a profile comparable across machines?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The standard hash and opening/final NAV are identical with and without realism.
- [ ] `workers: 0` and `workers: 1` produce bit-identical state.
- [ ] Every labelled realism case has a budget and baseline, and unlabelled cases are shown as skipped rather than invented.
- [ ] A regression is flagged when realism domains activate.
- [ ] The profile artifact carries platform/CPU metadata, before/after p95 and a hash-parity proof.
- [ ] A budget that passes only with a constraint disabled is reported as a finding, never as success.
- [ ] No raw ruleset id, hash or JSON appears without a plain name; `standard` and `realism_v1` are explained on first use.
- [ ] NAV values carry currency and unit, p95 is in milliseconds, and every comparison control is bounded and defaulted to the current run.
- [ ] The parity card shows hash and NAV side by side before release, and the receipt keeps both after.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the artifact panel open.
- [ ] A test flips one realism domain and asserts a hash change is reported even when NAV matches.

## Core dependencies (out of scope)

- Performance budgets, measurement and profile comparison are validity authority.
- The sharded and inline night-close paths are engine authority and must remain equivalent; the UI displays their state hashes.
- Realism zones and grid are engine authority; the UI displays NAV and hashes rather than recomputing them.
