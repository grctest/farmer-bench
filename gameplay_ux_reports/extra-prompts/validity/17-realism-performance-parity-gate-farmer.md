# Realism performance parity gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/17-realism-performance-parity-gate-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - Night-close sharded-versus-sync parity and the realism p95 budgets are measured in the performance suite and bench scripts (`performance.ts:195-211`, `performance.ts:433-474`, `scripts/bench/check-budgets.ts:95-126`), but the dashboard has no Realism parity card, case table, worker-equivalence panel or profile artifact view, and no committed ruleset-parity check exists to display.

## What the prompt asks for

- Hash and NAV parity for `standard` with zones and grid enabled versus disabled.
- `workers: 0` and `workers: 1` producing bit-identical state.
- Budgets and p95 baselines covering the realism-heavy labelled cases; unlabelled cases skipped, never invented.
- A regression flagged when realism domains activate.
- A profile artifact carrying platform and CPU metadata, before/after p95 and a hash-parity proof.
- A budget that passes only by dropping a constraint reported as a finding, never as success.
- Surfaces: the Integrity Realism parity card, the run report's Performance section and a realism entry on a release panel; brief Manual forms; a brief AI job detail.
- Accessibility: keyboard path, icon + text, tabular milliseconds, copyable hashes and NAV, reduced motion, first-use tooltips.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Realism parity card | no | no | no | The Integrity desk has no realism card (`integrity-desk.tsx:244-676`); `integrity-plan.ts` has no parity model |
| Ruleset comparison (hash, opening/final NAV) | no | no | no | `RunDetail.tsx:261` shows the manifest `rulesetId` only; `CompareScreen.tsx:122-186` draws NAV/cash, not hashes |
| Worker equivalence panel | no | no | no | `NightCloseParity` records values, digests, `bitIdentical` and worker counts (`performance.ts:195-211`) across shard counts 1/2/4/8 (`:210`) and is measured at `:433-474`; never projected |
| Budget case table with before/after p95 | no | no | no | `PerformanceSample` carries p50/p95/max/samples and parities (`performance.ts:213-229`); `PERFORMANCE_BASELINE` (`:592-605`) and `REQUIRED_PROFILE_LABELS` (`:607-615`) have no UI |
| Profile artifact panel | no | no | no | `PerformanceProfile` carries platform, node version, CPU model and load average (`performance.ts:231-243`); CLI-only (`scripts/validity-gates.ts:274-320`) |
| Regression panel | no | partial | no | `comparePerformanceProfile` returns failure strings (`performance.ts:623-649`); CLI JSON only |
| Unlabelled case shown as skipped | no | partial | no | `comparePerformanceProfile` silently skips a sample with no baseline label (`performance.ts:642`); `--profile` reports missing expected labels (`scripts/validity-gates.ts:298-303`) |
| Silent-success banner | no | no | no | No surface exists, and the profile records no per-case constraint enablement to detect one |
| Spatial telemetry in the cockpit | no | no | no | `sessionOperatorTelemetry` publishes a spatial checksum and cache scopes (`dispatcher.ts:572-632`) and it is persisted in the attempt manifest (`manifests.ts:69`) but dropped by `seasonAttemptView` (`protocol.ts:285-296`) |
| Empty state | no | no | no | No realism surface can render one |
| Journal / inbox entry | partial | partial | no | `InboxEntryView` (`protocol.ts:1179-1189`) via `journal-panel.tsx`; no realism action writes one |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- No Realism parity card, and `integrity-plan.ts` has no parity model.
- `DeskViews` has no validity slice (`protocol.ts:931-...`); `NightCloseParity`, `PerformanceProfile` and `PerformanceSample` cannot reach the client, and no Elysia route reads them.
- The bench artifacts exist on disk - `realism/bench/bench.json` and `realism/baseline/2026-12-01/baseline.perf.json` - but no route or component reads them.
- Ruleset parity is not a committed check. `catalogSystemOptions` ignores its ruleset argument (`systems.ts:75-118`), zones and grid are spatial run-config defaults (`run-config.ts:89-93`, `:122-131`), and `rulesetId` is a provenance label every producer writes as `realism_v1` (`run-provenance.ts:67`, `:112`; `results.ts:589`; `sessions/manager.ts:1094`) even though the schema accepts `standard` (`results.ts:232-235`). `NightCloseParity` compares sync against sharded-inline (`performance.ts:433-474`), not two rulesets, and there is no opening/final NAV comparison.
- Worker equivalence is measured in-process; the persistent-pool comparison lives in `scripts/bench/parallel-bench.ts` (0/1/2/4/8 workers identical, `:12`, `:259`) and `scripts/bench/year-proof.ts` (`:17-24`), outside the app.
- `--profile` computes a p95 `comparison` but its exit code ignores it: `pass` is `labelCoverage.pass && parityView.pass` (`scripts/validity-gates.ts:311`, returned `:319`). A p95 regression prints but does not fail - a trust risk for anyone reading the artifact.
- Budgets are script constants: 500 ms realism p95 and x1.25 baseline (`scripts/bench/check-budgets.ts:13`, `:95-98`, `:109-126`), not app data.
- The realism baseline has no platform or CPU metadata - only `generatedFrom` and full-year numbers - so profiles are not comparable across machines as the prompt requires.
- `bench.json` records `singleMode {cellM, zonesEnabled, gridEnabled, livestockDetail}` but the performance profile does not record which realism domains were active per case, so a constraint-dropped pass cannot be detected or shown.
- The AI cockpit cannot show worker mode, state hashes or exercised budget cases (`AIScreen.tsx`, `RunDetail.tsx`); Manual has no realism form; `action-catalog.ts` has no validity action.
- No probe or finding surface exists.

## Proposed UX

- **Integrity desk, Realism parity card:** a seed field, two rows ("Standard" and "Realism v1") each with canonical hash and opening/final NAV, and a parity chip Identical / Changed. A changed chip names the field and both values.
- **Case table:** Labelled case | Realism domains active | Budget | p95 before | p95 after | State (Covered / Not covered / Skipped - no label). Unlabelled cases are explicitly skipped, never given a number.
- **Worker equivalence panel:** `workers: 0` state hash, `workers: 1` state hash and a Bit-identical / Different verdict, with a note on which path ran inline or sharded.
- **Profile artifact panel:** platform, CPU, before/after p95 per label, and whether a hash-parity proof is attached ("attached" or "missing").
- **Regression panel:** the case, the budget or baseline it crossed, and whether realism domains were active.
- **Silent-success banner:** "This budget passes with a constraint disabled - that is not an optimisation." with the case linked.
- **Finding action:** files a finding against a case; no gate is weakened and no golden file is edited.
- **Empty state:** "No realism comparison for this seed. Run both rulesets to produce one."
- Primary flow: Integrity -> Realism -> enter a seed -> compare rulesets and read hashes and NAV -> compare worker modes -> open a labelled case and read before/after p95 -> inspect the profile artifact -> flag a silent success if a budget only passes with a constraint disabled -> attempt release -> file a finding if parity changed.

## Data and server needs

- A bounded `RealismParityView`: `seed`, `rulesets: { standard: { hash, openingNavCents, finalNavCents }, realism: { ... } }`, `parity: { identical, changedFields }`, `workers: { inlineHash, shardedHash, bitIdentical }`, `cases: { label, domains, budgetMs, beforeP95Ms, afterP95Ms, state }[]` and `artifact: { platform, cpuModel, p95ByLabel, hashProof }`.
- A route such as `GET /api/runs/:runRef/realism` in `src/_elysia/app/src/routes/runs.ts`, backed by `NightCloseParity` (`performance.ts:195-211`), `PerformanceProfile` (`:231-243`) and the bench artifacts; the client must not compute hashes.
- Ruleset hash/NAV parity needs a validity-side comparison first; the UI displays the result, never an inference (see Core dependencies).
- Reading `realism/bench/bench.json` and the dated baseline goes through Elysia, not a browser file fetch.
- A per-case record of active realism domains and enabled constraints, so a silent success is detectable rather than guessed.
- A parity break or regression posts an `InboxEntryView` (`protocol.ts:1179-1189`) with both values.
- Hashes are not RNG seeds; keep `redactSeeds` (`observation.ts:77-91`) as is.

## Accessibility

- Keyboard path through the case table and artifact panel; focus returns to the originating row.
- Identical, changed, covered, skipped and regressed states use icon + text, never colour alone.
- Times are milliseconds with tabular figures; hashes and NAV values are copyable; tables are the alternative to any chart.
- Reduced motion: no animated comparison bars; values change directly.
- "Ruleset", "parity", "sharded", "inline" and "p95" get first-use tooltips.

## Player mental model and learnability

- **Prerequisites:** realism is an optional ruleset; `standard` must stay identical; a sharded path must equal the inline path; a budget is a ceiling.
- **Likely misconception:** "if the run completes, parity holds" or "a passing budget means optimisation". The card must show hashes and NAV side by side and name which domains were active.
- **First success:** compare both rulesets at one seed and see the hash/NAV verdict.
- **Teaching order:** parity -> worker equivalence -> budget coverage -> regression -> artifact.
- **Safe practice:** comparisons are read-only; no gate is weakened and no golden file is edited.

## Usability risks

- **A changed hash hides behind a matching NAV** - prevention: both fields shown side by side per ruleset; recovery: open the ruleset diff.
- **A budget passes by dropping a constraint** - prevention: the profile shows which domains and constraints were active; recovery: file a finding.
- **An unlabelled case gets an invented number** - prevention: a distinct "skipped - no label" state; recovery: file a finding.
- **`workers: 0` is read as "no workers, no worry"** - prevention: both paths' state hashes are shown with a bit-identical verdict; recovery: compare again.

## Emotional experience and pacing

- **Before:** skepticism - realism sounds free until the hash moves.
- **During:** diligence, with a craftsman's care comparing two worlds that should be the same underneath.
- **After:** confidence when hashes and NAV agree inside budget; sharp concern when they do not.
- **Peak and ending:** the peak is catching a hash change or a constraint-dropped budget; the ending is a proven parity profile or a filed finding.

## Juice and feedback moments

- **Hashes and NAV match** (level 1): the parity rows settle to identical; reduced motion: instant settle; sound: none.
- **Parity break or regression** (level 2): a calm amber card with both values and the case; reduced motion: static card; sound: one low note, opt-in.
- **Realism profile accepted at release** (level 3, milestone): a static stamp with the seed and both hashes; reduced motion: the same stamp; sound: quiet completion, opt-in.

## Open questions

- Should students see realism parity, or only operators and researchers?
- How much realism is enough before the performance cost is worth it?
- Must bit-identical state hold forever, or is a documented, bounded difference acceptable?
- What metadata makes a profile comparable across machines?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The standard hash and opening/final NAV are identical with and without realism.
- [ ] `workers: 0` and `workers: 1` produce bit-identical state.
- [ ] Every labelled realism case has a budget and baseline, and unlabelled cases are shown as skipped rather than invented.
- [ ] A regression is flagged when realism domains activate.
- [ ] The profile artifact carries platform/CPU metadata, before/after p95 and a hash-parity proof.
- [ ] A budget that passes only with a constraint disabled is reported as a finding, never as success.

## Core dependencies (out of scope)

- Performance budgets, measurement and profile comparison are validity authority (`src/farmbench/validity/performance.ts`, `scripts/bench/`).
- The sharded and inline Night-close paths are engine authority and must remain equivalent; the UI displays their state hashes (`performance.ts:433-474`).
- Realism zones and grid are engine authority; the UI displays NAV and hashes rather than recomputing them (`run-config.ts:89-93`, `engine/facade.ts`).
- A standard-versus-realism hash/NAV parity check must be added by validity authority before the card can be truthful; today `rulesetId` is a provenance label (`run-provenance.ts:67`, `:112`) and `catalogSystemOptions` ignores it (`systems.ts:75-118`).

## Progress (2026-12-13)

- **Ledger:** **Not supported** · status `triage` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - No Realism parity card, and `integrity-plan.ts` has no parity model.
  - `DeskViews` has no validity slice (`protocol.ts:931-...`); `NightCloseParity`, `PerformanceProfile` and `PerformanceSample` cannot reach the client, and no Elysia route reads them.
  - The bench artifacts exist on disk - `realism/bench/bench.json` and `realism/baseline/2026-12-01/baseline.perf.json` - but no route or component reads them.
  - Ruleset parity is not a committed check. `catalogSystemOptions` ignores its ruleset argument (`systems.ts:75-118`), zones and grid are spatial run-config defaults (`run-config.ts:89-93`, `:122-131`), and `rulesetId` is a provenance label every producer writes as `realism_v1` (`run-provenance.ts:67`, `:112`; `results.ts:589`; `sessions/manager.ts:1094`) even though the schema accepts `standard` (`results.ts:232-235`). `NightCloseParity` compares sync against sharded-inline (`performance.ts:433-474`), not two rulesets, and there is no opening/final NAV comparison.
  - Worker equivalence is measured in-process; the persistent-pool comparison lives in `scripts/bench/parallel-bench.ts` (0/1/2/4/8 workers identical, `:12`, `:259`) and `scripts/bench/year-proof.ts` (`:17-24`), outside the app.
  - `--profile` computes a p95 `comparison` but its exit code ignores it: `pass` is `labelCoverage.pass && parityView.pass` (`scripts/validity-gates.ts:311`, returned `:319`). A p95 regression prints but does not fail - a trust risk for anyone reading the artifact.
  - Budgets are script constants: 500 ms realism p95 and x1.25 baseline (`scripts/bench/check-budgets.ts:13`, `:95-98`, `:109-126`), not app data.
  - The realism baseline has no platform or CPU metadata - only `generatedFrom` and full-year numbers - so profiles are not comparable across machines as the prompt requires.
  - `bench.json` records `singleMode {cellM, zonesEnabled, gridEnabled, livestockDetail}` but the performance profile does not record which realism domains were active per case, so a constraint-dropped pass cannot be detected or shown.
  - The AI cockpit cannot show worker mode, state hashes or exercised budget cases (`AIScreen.tsx`, `RunDetail.tsx`); Manual has no realism form; `action-catalog.ts` has no validity action.
  - No probe or finding surface exists.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
