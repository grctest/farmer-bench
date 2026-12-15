# Realism performance parity gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/17-realism-performance-parity-gate-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the season recap surfaces the engine's sharded-parity notice and the run details show a raw ruleset id, but the ruleset hash/NAV comparison, worker-mode equivalence, budget cases and profile artifact have no dashboard projection; the bench artifacts sit unserved on disk.

## What the prompt asks for

- Prove ruleset parity: enabling zones and grid leaves the `standard` canonical hash and opening/final NAV unchanged.
- Prove worker equivalence: `workers: 0` and `workers: 1` produce bit-identical state.
- Cover the budgets: a budget and p95 baseline for every realism-heavy labelled case; unlabelled cases are skipped, never invented.
- Detect a regression when realism domains activate.
- Keep the evidence: platform and CPU metadata, before/after p95 and a hash-parity proof in the profile.
- Refuse silent success: a budget met by dropping a constraint is a finding, never a pass.
- Bounded, read-only comparison controls; never weaken a gate or edit a golden file.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Parity card: standard vs realism hash and NAV | no | no | no | `RulesetParity` is produced by `checkRulesetParity` (`src/farmbench/validity/performance.ts:432-484`); no route serves it |
| Case table: label, domains, budget, p95, coverage | no | no | no | `realism/bench/bench.json` carries one unlabelled full-year case; nothing reads it |
| Worker equivalence panel | no | no | partial | 4-shard vs sync parity runs inside the engine (`grid-tick.ts:1499-1531`); AI shows only attempts N/M (`live-output.tsx:124-126`) |
| Profile artifact: platform, CPU, p95, proof | no | no | no | `PerformanceProfile` type (`performance.ts:236-246`) and machine metadata (`:691-701`); unserved |
| Regression state | no | no | no | `comparePerformanceProfile` (`performance.ts:736-762`); no surface |
| Silent-success banner | no | no | no | the profile has no constraint-on/off field to compare |
| Ruleset identity in plain language | partial | partial | partial | raw id badge `farm-summary.tsx:276-285`, `history-desk.tsx:609-611`; always `realism_v1` (`runner/results.ts:589`) |
| Sharded parity in the season recap | yes | no | no | `season-recap.ts:672-685` from the `GRID_SHARD_PARITY` notice (`grid-tick.ts:1515-1531`) |
| Budget versus committed baseline | no | no | no | CI only (`scripts/bench/check-budgets.ts`) |
| Receipt after comparison or release | no | no | no | nothing in the dashboard |

Legend: yes = the surface shows it today; partial = an adjacent element exists but does not do the job; no = nothing does it. Guided Farm = the `/game` screen and Farm Office desks; Manual = the `/play` forms and the `/runs` evidence views; AI cockpit = the `/ai` job view.

## Gaps

- No dashboard route serves the bench artifacts (`realism/bench/bench.json`, `realism/baseline/2026-12-01/baseline.perf.json`) or any parity profile; `release-evidence.ts:49-54` says the bench artifacts exist on disk but no route serves them.
- That same entry says "a committed ruleset-parity check does not exist yet", which is stale: `checkRulesetParity` is at `performance.ts:432-484` and tested at `tests/unit/validity/ruleset-parity.test.ts:29-40`. The release panel repeats an outdated claim.
- Hash parity and NAV parity are never shown side by side. `RulesetParity` carries `openingNavCents`, `standardOpeningNavCents`, `realismFinalNavCents`, `standardFinalNavCents`, `hashIdentical` and `navIdentical` (`performance.ts:406-420`), and nothing renders them.
- The ruleset badge is a raw `realism_v1` string (`farm-summary.tsx:277-285`), and provenance hard-codes the same id (`results.ts:589`, `run-config.ts:241`, `run-provenance.ts:67`). A player cannot tell that "standard" is a projection, not a saved run.
- The season recap's Sharded parity row is the only visible parity, and it prints the notice message rather than the two state hashes or worker counts that the notice metadata already carries (`grid-tick.ts:1523-1531`).
- There is no case table, and the only bench case is the unlabelled full-year single mode in `realism/bench/bench.json`, so "skipped - no label" cannot even be demonstrated from real data.
- Two budget languages coexist with no reconciliation: `PERFORMANCE_BUDGETS` puts a tick at 50 ms (`performance.ts:39-54`), the tick bench uses a 500 ms provisional budget and a baseline x1.25 (`scripts/bench/tick-bench.ts:17`, `scripts/bench/check-budgets.ts:15`), and the committed tick p95 is 6265 ms (`realism/bench/bench.json`). A player would reasonably ask which budget governs.
- Worker modes are undocumented on screen: `nightCloseSync` is workers 0 (`engine/spatial/parallel/pool.ts:46-55`), inline sharded is workers = shard count (`:71-101`), and threaded is described at `scripts/bench/parallel-workers.ts:31-41`.
- No platform/CPU metadata, no before/after pairing, no hash-parity proof attachment and no constraint-on/off check reach any surface.

## Proposed UX

- **Integrity desk, Boundaries tab:** a "Realism parity" card under Evidence bundle. Header chips: `parity` (identical / changed), `budget` (within / exceeded / not measured), `proof` (attached / missing). If nothing is served, the card is one honest row naming the artifact paths and the command to copy - never a green tick.
- **Two parity rows of equal weight:** "Standard hash `a871 3b8e …`" and "Realism hash `3f2a 9c1b …`" with one shared verdict badge, then "Opening NAV $X" and "Final NAV $Y" for each ruleset. NAV carries `$` and its unit; hashes wrap in 8-character groups and copy in full. NAV is never the only thing above the fold.
- **Case table for labelled cases only:** label, active realism domains (`zones`, `grid`, `livestock`), budget ms, p95 before → after, and coverage state (`covered`, `not covered`, `skipped - no label`). An unlabelled case shows the words and no number. At 360 px each case becomes a stacked card.
- **Worker equivalence:** two rows - "workers: 0 · single-threaded reference" and "workers: 1 · inline sharded" - each with its merged state hash and a verdict word, "bit-identical" or "differs", plus a note that two or more workers use threads.
- **Profile artifact panel:** platform, CPU, node version, per-label p95 with baseline and limit, and "hash-parity proof: attached / missing". A missing platform reads "missing", never blank.
- **Regression panel:** the case, the budget it crossed and "realism domains active: yes/no" as a word.
- **Silent-success banner:** "This budget passes with a constraint disabled - that is not an optimisation." with the case linked and a File finding action.
- **Bounded controls:** `standard` and `realism_v1` as a two-option list, seed defaulted to the current run, worker mode a two-option control. Everything is read-only; no golden-file path is editable anywhere.
- **Receipt:** after a comparison the card keeps both hashes, both NAV values and the profile metadata until dismissed.
- **Primary flow:** (1) notice the card; (2) compare the two hashes and NAV; (3) check worker equivalence; (4) open a case and read budget and p95; (5) read the regression state; (6) inspect the artifact metadata; (7) file a finding or accept - never weaken a gate.

## Data and server needs

- A read-only route following the lens precedent (`routes/lenses.ts:1-26`, `lens-evidence.ts`): read `realism/bench/bench.json`, the latest `realism/baseline/*/baseline.perf.json` and a committed parity artifact, then return views. There is no such artifact yet; `RulesetParity` (`performance.ts:406-420`) needs a JSON emitter from the bench script.
- Protocol: `RealismParityView` with `rulesetPair`, `navPair`, `workerModes`, `cases`, `profile`, `regression` and `proofAttached`, every state an explicit word rather than a boolean.
- `GRID_SHARD_PARITY` notice metadata is already on the wire (`grid-tick.ts:1523-1531`), so the recap can render `syncValue`, `shardedValue`, `syncWorkers` and `shardedWorkers` with no engine change.
- Parse p95 values from the bench JSON as numbers with `ms`; never recompute a percentile in the client.
- No write route: no gate weakening and no golden edits, by construction.

## Accessibility

- Keyboard path through parity rows, case rows and the artifact panel; focus returns to the originating row.
- Identical, changed, covered, skipped and regressed are icon + word, never colour alone.
- Times are milliseconds with tabular figures; NAV carries `$` and unit; hashes are copyable and wrap visually while copying in full.
- The table is the alternative to any chart; no animated comparison bars, or static values only under reduced motion.
- First-use glossary tooltips for "ruleset", "parity", "sharded", "inline" and "p95".
- At 360 px the parity card and case table stack with no horizontal scroll, and comparison controls are 44 px.
- Axe clean with the artifact panel open; a row's accessible name reads "tick p95: 6265 ms, baseline 5012 ms, limit 6266 ms, state within".

## Player mental model and learnability

- **Prerequisites:** realism is an optional ruleset; `standard` must stay identical; a sharded path must equal the inline path; a budget is a ceiling.
- **Likely misconception:** "if the run completes, parity holds" and "a passing budget means optimisation". Completing is not equal state, and a budget can pass by dropping a constraint.
- **First success:** compare both rulesets at one seed and see identical hashes and NAV.
- **Teaching order:** parity, worker equivalence, budget coverage, regression, artifact.
- **Safe practice:** comparisons are read-only; no gate is weakened and no golden file is edited.

## Usability risks

- **A changed hash hides behind a matching NAV** - prevention: both parity rows shown together with equal weight; recovery: open the ruleset diff.
- **A budget passes by dropping a constraint** - prevention: the profile shows which domains and constraints were active; recovery: file a finding.
- **An unlabelled case gets an invented number** - prevention: a distinct "skipped - no label" state; recovery: file a finding.
- **`workers: 0` is read as "no workers, no worry"** - prevention: both modes' state hashes with a bit-identical verdict; recovery: compare again.
- **The worker comparison runs the two modes against different seeds** - prevention: the seed is shown on both rows and locked during the comparison; recovery: rerun from the case row.
- **Two budgets disagree and neither is labelled** - prevention: each number names its source (engine budget or baseline x1.25); recovery: file a finding against the unlabelled one.

## Emotional experience and pacing

- **Before:** skepticism - realism sounds free until the hash moves.
- **During:** diligence, with a craftsman's care comparing two worlds that should be the same underneath.
- **After:** confidence when hashes and NAV agree inside budget; sharp concern when they do not.
- **Peak and ending:** the peak is catching a hash change or a constraint-dropped budget; the ending is a proven parity profile or a filed finding.

## Juice and feedback moments

- **Hashes and NAV settle identical** (level 1): the two parity rows settle to "identical"; reduced motion: instant settle; sound: none.
- **A parity break or regression** (level 2): a calm amber card with both values and the case; reduced motion: static card; sound: one low note, opt-in.
- **The realism profile is accepted at release** (level 3): a static stamp with the seed and both hashes; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see realism parity, or only operators and researchers?
- How much realism is enough before the performance cost is worth it?
- Must bit-identical state hold forever, or is a documented, bounded difference acceptable?
- Which of the two budget systems is the public one?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The standard hash and opening/final NAV are identical with and without realism.
- [ ] `workers: 0` and `workers: 1` produce bit-identical state.
- [ ] Every labelled realism case has a budget and baseline; unlabelled cases show as skipped rather than invented.
- [ ] A regression is flagged when realism domains activate.
- [ ] The profile artifact carries platform/CPU metadata, before/after p95 and a hash-parity proof.
- [ ] A budget that passes only with a constraint disabled is reported as a finding, never as success.
- [ ] No raw ruleset id, hash or JSON appears without a plain name; `standard` and `realism_v1` are explained on first use.
- [ ] NAV values carry currency and unit, p95 is in milliseconds, and every comparison control is bounded and defaulted to the current run.
- [ ] The parity card shows hash and NAV side by side before release, and the receipt keeps both after.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the artifact panel open.
- [ ] A test flips one realism domain and asserts a hash change is reported even when NAV matches.

## Core dependencies (out of scope)

- Performance budgets, measurement and profile comparison are validity authority (`src/farmbench/validity/performance.ts`).
- The sharded and inline night-close paths are engine authority and must remain equivalent (`src/farmbench/engine/spatial/parallel/pool.ts`); the UI displays their state hashes.
- Realism zones and grid are engine authority; the UI displays NAV and hashes rather than recomputing them.
- A committed parity artifact and a read-only route are server/validity work; without them the card can only state what is not published.
