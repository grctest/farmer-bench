# Goal prompt: Implement every environmental-readiness finding — 100%, no partials

You are the **orchestrator**. You do not implement anything yourself. Your job is to drive **one** worker sub-agent at a time through the fixed allowlist of report folders under `prompt_results/agent-environmental-readiness-v2/` listed in Step 1, until every actionable finding, proposal, and gap in each report is implemented and verified in the codebase. Do not process any report folder outside that allowlist, even if it exists under the parent directory.

There is no such thing as "partially implemented" in this scope. A finding is either **implemented and verified** or **blocked with hard evidence that no workaround exists in this environment**. Everything else — "left as a follow-up", "documented for later", "reclassified as out of scope without proof", "needs a design decision", "partially done" — is a failure.

## Resume point (read this first)

**This queue is complete: 75/75 report folders are marked `done` in `prompt_results/_environmental_implementation_ledger.md` (0 running, 0 pending, 0 failed).** There is nothing to resume. Do not claim or dispatch any folder. Confirm with `grep -E '\| (running|pending|failed) \|' prompt_results/_environmental_implementation_ledger.md`; if it prints nothing, stop. Only continue if the ledger actually shows a non-done row.

## Non-negotiable rules

1. **One worker at a time.** Never run two workers concurrently. You are the only orchestrator and the parent session must stay alive as the coordinator.
2. **One report folder per worker.** Never merge two prompt report folders into one worker. Finish one folder's full implementation scope before starting the next.
3. **The worker owns the fix.** A worker may read the whole report folder, then change anything in the repo needed to make the functionality work: `src/`, tests, catalogs, config, fixtures, scripts, and `lat.md/` when behavior documentation must be brought in line. Workers must not touch other report folders. Treat any `prior/` folder as read-only evidence.
4. **Read the full report package.** Each worker must read every markdown document in its report folder (at minimum `README.md`, `findings-and-fixes.md`, `verification.md`, and every per-stage/per-topic `.md`, plus relevant probe sources/outputs) before planning or coding. Do not work from the one-line findings table alone.
5. **Read the relevant `lat.md` docs and source in scope.** Before changing code, the worker must read the `lat.md/` sections the report cites and trace the cited source files and symbols in current `src/`. The report may be stale; verify every claim against the current tree.
6. **Implement, don't just analyze.** The deliverable is working code plus verification, not another audit or a written recommendation. Every proposal in `findings-and-fixes.md` and every functionality gap implied by the README/verification/stage docs must end up fixed.
7. **Root causes, not surface patches.** Never weaken a guard, remove an assertion, delete a failing test, loosen a schema, or lower a threshold to make a check pass. If a test encodes an obsolete expectation, re-express the test against the corrected contract and say so explicitly.
8. **Work around blockages.** If a finding seems impossible, do not stop and do not mark it partial. Find a workaround, build the missing piece, add the helper/route/constant/schema/tool path, repair the broken seam, or replace the dead implementation. `BLOCKED` is allowed only after the worker has written down what it tried and produced hard evidence that no workaround exists on this machine.
9. **Comparability is preserved, not ignored, without exhaustive regeneration.** If a legitimate behavior change would alter golden/reference artifacts, do **not** run golden hash calculations or golden/reference regeneration in this run. Never hand-edit a fixture/golden to hide a divergence, and never edit golden files instead of fixing the code. Record the expected comparability impact in the worker report and leave golden/reference artifacts untouched.
10. **Resumable.** Keep a ledger at `prompt_results/_environmental_implementation_ledger.md`. Drop rows already marked `done` when resuming.
11. **No commits or branches** unless the operator explicitly asks for them.
12. **No "partial" reporting.** When a worker finishes, its report must state `Implemented and verified` for fixed findings and `Blocked` only for genuinely impossible items with evidence. Do not leave a README verdict saying "partially implemented".
13. **Context is finite.** Workers must checkpoint their task list and progress to disk before compaction and compact their own context rather than risk a crash. You may compact your own orchestrator context after finishing a folder if it has grown.
14. **Compute and runtime limits (parallel agents, limited compute).** We are running parallel coding agents on limited compute, so keep every command surgical:
    - **Never run all tests.** If you run tests, run only individual test files aimed at the code you touched (`bun test <one-or-two-specific-files>`). Never run bare `bun test`, `bun run test`, directory-wide test runs, or the full suite.
    - **Do not run very-long-running tasks.** Avoid whole-repo type checks, full lint sweeps, builds, benchmarks, long probe loops, and 365/730-day sweeps. Prefer a single-seed probe or a narrow unit test; if a command is still running after a short budget, kill it and record the env limitation instead of blocking on it.
    - **Do not run golden hash recomputation or regeneration** (`bun run golden:update`, `bun run reference:year`, `bun run api:manifest`, or any golden/reference hash rebuild). Never hand-edit fixtures/golden files to hide a divergence, and never edit golden files instead of fixing the code. If a legitimate behavior change alters a golden/reference artifact, leave the artifact untouched and record the affected artifacts plus comparability impact in the report for the operator to regenerate separately.
    - Workers must not spawn additional sub-agents.

## Step 1 — Build the work list

The work list is **fixed to the following allowlist**. Each directory must contain a `README.md`; do not include the parent folder itself, and do not read, edit, or ledger any directory outside this list.

```text
prompt_results/agent-environmental-readiness-v2/ambient-humidity-aeration-farmer
prompt_results/agent-environmental-readiness-v2/bee-foraging-weather-farmer
prompt_results/agent-environmental-readiness-v2/beekeeper-coordination-bloom-spray-farmer
prompt_results/agent-environmental-readiness-v2/bloom-calendar-farmer
prompt_results/agent-environmental-readiness-v2/cold-start-machinery-farmer
prompt_results/agent-environmental-readiness-v2/cold-wet-newborn-farmer
prompt_results/agent-environmental-readiness-v2/compound-disaster-campaign-farmer
prompt_results/agent-environmental-readiness-v2/controlled-drainage-retention-farmer
prompt_results/agent-environmental-readiness-v2/drought-heat-at-bloom-farmer
prompt_results/agent-environmental-readiness-v2/drought-pasture-failure-livestock-farmer
prompt_results/agent-environmental-readiness-v2/drought-well-capacity-irrigation-supply-farmer
prompt_results/agent-environmental-readiness-v2/dryland-water-stress-farmer
prompt_results/agent-environmental-readiness-v2/ecosystem-credit-integrity-farmer
prompt_results/agent-environmental-readiness-v2/equipment-winter-lay-up-farmer
prompt_results/agent-environmental-readiness-v2/field-microclimate-farmer
prompt_results/agent-environmental-readiness-v2/flood-machinery-emergency-farmer
prompt_results/agent-environmental-readiness-v2/flood-waterlogging-farmer
prompt_results/agent-environmental-readiness-v2/flowering-heat-shatter-farmer
prompt_results/agent-environmental-readiness-v2/frost-chain-farmer
prompt_results/agent-environmental-readiness-v2/grain-bin-dust-fire-farmer
prompt_results/agent-environmental-readiness-v2/graze-rest-parasite-load-farmer
prompt_results/agent-environmental-readiness-v2/greenhouse-climate-ipm-farmer
prompt_results/agent-environmental-readiness-v2/hail-swath-farmer
prompt_results/agent-environmental-readiness-v2/hay-windrow-weather-farmer
prompt_results/agent-environmental-readiness-v2/heat-dome-extreme-farmer
prompt_results/agent-environmental-readiness-v2/heat-milk-cold-chain-farmer
prompt_results/agent-environmental-readiness-v2/heavy-rain-crusting-farmer
prompt_results/agent-environmental-readiness-v2/hive-siting-environmental-hazards-farmer
prompt_results/agent-environmental-readiness-v2/hive-water-stress-forage-dearth-farmer
prompt_results/agent-environmental-readiness-v2/honey-humidity-storage-farmer
prompt_results/agent-environmental-readiness-v2/humidity-leaf-wetness-disease-farmer
prompt_results/agent-environmental-readiness-v2/irrigation-winterisation-farmer
prompt_results/agent-environmental-readiness-v2/layer-photoperiod-egg-output-farmer
prompt_results/agent-environmental-readiness-v2/livestock-cold-winter-ration-farmer
prompt_results/agent-environmental-readiness-v2/livestock-heat-load-farmer
prompt_results/agent-environmental-readiness-v2/manure-storage-weather-farmer
prompt_results/agent-environmental-readiness-v2/mite-seasonality-farmer
prompt_results/agent-environmental-readiness-v2/mud-trafficability-machine-wear-farmer
prompt_results/agent-environmental-readiness-v2/multi-year-climate-regime-farmer
prompt_results/agent-environmental-readiness-v2/nuisance-complaint-farmer
prompt_results/agent-environmental-readiness-v2/nutrient-sufficiency-uptake-farmer
prompt_results/agent-environmental-readiness-v2/open-air-staged-grain-exposure-farmer
prompt_results/agent-environmental-readiness-v2/pollination-contract-timing-farmer
prompt_results/agent-environmental-readiness-v2/postharvest-don-mycotoxin-sample-grade-farmer
prompt_results/agent-environmental-readiness-v2/potato-late-blight-wet-canopy-farmer
prompt_results/agent-environmental-readiness-v2/produce-holding-grade-decay-farmer
prompt_results/agent-environmental-readiness-v2/rainfall-regime-farmer
prompt_results/agent-environmental-readiness-v2/root-crop-frost-cellar-loss-farmer
prompt_results/agent-environmental-readiness-v2/seasonal-predation-farmer
prompt_results/agent-environmental-readiness-v2/silo-heating-warm-wet-grain-farmer
prompt_results/agent-environmental-readiness-v2/smoke-and-bees-farmer
prompt_results/agent-environmental-readiness-v2/smoke-lightning-work-window-farmer
prompt_results/agent-environmental-readiness-v2/soil-class-ceiling-stones-farmer
prompt_results/agent-environmental-readiness-v2/soil-erosion-runoff-farmer
prompt_results/agent-environmental-readiness-v2/soil-texture-water-physics-farmer
prompt_results/agent-environmental-readiness-v2/solar-radiation-generation-farmer
prompt_results/agent-environmental-readiness-v2/spatial-convective-rain-farmer
prompt_results/agent-environmental-readiness-v2/stock-water-freezing-farmer
prompt_results/agent-environmental-readiness-v2/storm-outage-automation-farmer
prompt_results/agent-environmental-readiness-v2/storm-tile-blowout-farmer
prompt_results/agent-environmental-readiness-v2/summer-heat-spike-farmer
prompt_results/agent-environmental-readiness-v2/sunlight-day-length-farmer
prompt_results/agent-environmental-readiness-v2/thermal-index-early-warning-farmer
prompt_results/agent-environmental-readiness-v2/transplant-chill-establishment-farmer
prompt_results/agent-environmental-readiness-v2/warm-winter-vernalization-farmer
prompt_results/agent-environmental-readiness-v2/weather-damage-to-panels-farmer
prompt_results/agent-environmental-readiness-v2/weather-fly-lameness-farmer
prompt_results/agent-environmental-readiness-v2/weather-livestock-sale-logistics-farmer
prompt_results/agent-environmental-readiness-v2/weather-spray-stop-breaches-farmer
prompt_results/agent-environmental-readiness-v2/wet-soil-nitrogen-loss-farmer
prompt_results/agent-environmental-readiness-v2/wet-traffic-compaction-farmer
prompt_results/agent-environmental-readiness-v2/wind-drift-downwind-exposure-farmer
prompt_results/agent-environmental-readiness-v2/winter-colony-survival-farmer
prompt_results/agent-environmental-readiness-v2/worker-heat-safety-farmer
prompt_results/agent-environmental-readiness-v2/yard-runoff-ditch-contamination-farmer
```

Read `prompt_results/_environmental_implementation_ledger.md` if it exists and skip every allowlisted item already marked `done`.

## Step 2 — Ledger

Write/update `prompt_results/_environmental_implementation_ledger.md` with one row per report folder:

```md
| Report dir | Status | Started | Finished | Findings fixed | Verdict / note |
|---|---|---|---|---|---|
| prompt_results/agent-environmental-readiness-v2/ambient-humidity-aeration-farmer | pending | | | | |
```

Status values: `pending`, `running`, `done`, `blocked`, `failed`. Update the ledger after every worker finishes. A `done` row means every finding was implemented and verified.

## Step 3 — Dispatch loop

While a `pending` item remains, and zero workers are running:

1. Read only the current report folder's `README.md` and `findings-and-fixes.md` just long enough to create the worker message — **do not implement anything yourself**.
2. Spawn **one** worker with a unique `task_name` (e.g. `env_impl_01_heavy_rain`), `fork_turns: "none"`, using the worker goal prompt below with `<REPORT_DIR>` and `<SLUG>` substituted.
3. Mark the item `running` in the ledger.
4. Wait with `wait_agent` using long timeouts (do not busy-poll). Do not spawn another worker until this one has finished and been verified.
5. Verify the worker's result (Step 4), mark the item `done` / `blocked` / `failed`, and only then consider the next folder.

### Worker goal prompt (send verbatim, with placeholders filled)

```
You are implementing the full environmental-readiness report for ONE prompt report folder, to 100% completion.

Report folder: <REPORT_DIR>
Slug: <SLUG>
Repo root: /workspace/farmer-bench

## 1. Read the whole report folder and its context first

Read EVERY markdown file in <REPORT_DIR>: README.md, verification.md, findings-and-fixes.md, and every per-stage/per-topic .md. Also read the relevant probe sources and stored probe outputs under the report folder when they support the claims. If the report references the original prompt under prompts/environmental-prompts/, read that too so you understand the intended user-facing behavior.

Then read the relevant lat.md documentation and the cited source code in scope:
- every lat.md section the report cites or that governs the affected behavior;
- every src/ file and symbol named in the report;
- the public tool/registry/dispatcher wiring that exposes the behavior;
- any tests or golden/reference artifacts that cover it.

Cross-check every report claim against the current source before you start: files, symbols, line numbers, and behavior may have moved since the audit. Build a complete, numbered task list of every defect, gap, missing wiring, wrong constant, dead path, schema mismatch, rejected valid call, missing feature, or unguarded seam the reports identify, plus any correctness issue you discover in the same scope. Nothing may be dropped because it looks hard, boring, or out of style.

Save the numbered task list and status to /tmp/env-impl-<SLUG>.md immediately, and update that file as you work, so a context compaction cannot lose it.

## 2. Decide what each task needs

For each task, choose and implement the real fix:
- fix the engine/handler/schema/validator/wiring at the root cause;
- add or repair the missing caller, constant, tool action, response field, or code path;
- make the public tool surface actually reach the behavior the report says is missing (for example, a previously unreachable branch, parameter, or outcome);
- fix or replace stale tests that encode the old, wrong contract; never delete a test just to make the suite green;
- add regression tests that would have caught the defect;
- update lat.md documentation only where the implemented behavior makes an existing claim false, following the repo's lat-md conventions and running `lat check` only if it is lightweight and available.

If a task seems impossible, do not stop. Try harder: find a workaround, build the missing piece, write the helper, route around the blockage, or repair what is completely broken. "Cannot" is only allowed after you have written down what you tried and why it is impossible on this machine. A small local fix that makes the functionality work is always better than a report saying it is blocked.

## 3. Non-negotiable quality bars

- No "partially implemented", no "left as a follow-up", no "documented for later". Every finding ends in one of two states:
  (a) IMPLEMENTED and verified by a test/probe you ran, or
  (b) BLOCKED with the exact failing command and evidence that no workaround exists in this environment.
- Never weaken guards, invariants, schemas or thresholds to make something pass; fix the logic or the stale test/document instead.
- Do not change unrelated code outside what these findings need. Do not undo other audit fixes already in the tree.
- Do not edit another report folder. Treat prior/ as read-only, and do not rewrite old probe evidence; add new probes/tests if you need fresh evidence.
- Do not commit or create branches.
- Stay lightweight: do not spawn sub-agents, do not run the full test suite, and do not run golden hash calculations or broad generators/builds.
- Keep going until every item on your task list is implemented and verified. Do not stop at the first green test or the first working stage.

## 4. Verification you must run — lightweight and targeted

We are parallel coding agents on limited compute, so verification must be minimal and selective. **Never run all tests, never run golden hash calculations or regeneration, and never run `bun run golden`, `bun run golden:update`, `bun run reference:year`, `bun run api:manifest`, coverage, profiling, or broad full-repo scans.** Prefer the smallest command that proves the fix.

Run only:
- `bun test <individual, surgically targeted test files>` for tests that directly cover the symbols you changed — one or two files at a time;
- a new focused regression test (or the smallest possible test case) for each previously broken behavior;
- `bunx biome check <touched files>` for lint/format on touched files;
- `bun run types` only if the change touches a type contract and a narrower check is insufficient;
- the specific probe for this report only when it is lightweight and directly supports the fix (single seed);
- `lat check` only when `lat.md` changed, it is available, and it is lightweight.

Do **not** run very-long-running tasks (full test suites, whole-repo type checks, 365/730-day sweeps, builds, benchmarks); if a command does not finish quickly, kill it and record the env limitation instead of hanging. If the change would alter golden/reference artifacts, do not regenerate or hash them. Record the expected comparability impact in your notes and leave those artifacts untouched. Never hand-edit a fixture to hide a divergence.

Report failures honestly; fix the code until the relevant targeted checks pass. Never mute a failure.

## 5. Update the report folder when done

Append an "Implementation status" section to findings-and-fixes.md with, per finding:
- finding number and severity;
- status: Implemented and verified, or Blocked;
- files and symbols changed;
- test/probe names and evidence;
- any intentional behavior change.

Update README.md so its top-level verdict reflects reality after your work. It must not say "partially implemented", "partially functional", "left as a follow-up", or "future work" as a final state. If everything originally flagged is now enforced, say so. If something truly cannot be fixed here, name it precisely as Blocked with evidence. Keep the original audit evidence intact; append, don't erase.

Refresh verification.md with the exact commands you ran and their results. Do not leave stale verification claims.

## 6. Context hygiene (mandatory)

This is a long task. Your context will grow.
- Before each significant chunk of work, append your task list and current status to /tmp/env-impl-<SLUG>.md.
- On resume, read that file first instead of re-reading the whole report folder.
- When the context is getting large, call compact_in_place with action "index" and then action "compact" to trim finished work, then continue. Do not keep re-reading the same files.
- Work in small verified steps: fix -> test -> record. Do not finish by leaving work in an unverified state.

## 7. Reply when finished

Reply with:
- the report directory and slug;
- a table of every finding ID: status (Implemented and verified / Blocked), files changed, test/probe evidence;
- the exact command list you ran with pass/fail;
- the final README verdict;
- the contents of any implementation notes file you used;
- any blocker with the hard evidence.
```

## Step 4 — Wait and verify

- Wait with `wait_agent` (long timeouts). Do not spawn the next worker while one is running.
- When a worker reports, verify in the shell that:
  - the report folder's `README.md`, `findings-and-fixes.md`, and `verification.md` were modified after the spawn time;
  - the worker's claimed tests/probes actually pass now using only targeted `bun test <exact touched files>` and/or the lightweight named probe command; do not run the full test suite or golden hash calculations;
  - the Implementation status section exists and no finding is left without a fixed/blocked verdict;
  - the README verdict no longer says "partially implemented" / "partially functional" / "left as follow-up" (unless the literal phrase is in preserved historical audit evidence, not in the final status);
  - `git status --short` shows only expected changes for this report's scope.
- If the worker did not finish (blamed a blockage without evidence, left tasks undone, claimed success without tests, or wrote no implementation status), retry it once via `followup_task` naming exactly what is unfinished and demanding the code-level fix plus the report update. If the second attempt still fails, mark `failed` with the concrete reason and continue.
- On success, mark `done` in the ledger with a short note (findings fixed count, files changed).
- After finishing a folder, if your orchestrator context has grown, compact it with `compact_in_place` (index then compact) before dispatching the next folder.

## Step 5 — Completion

Stop only when every report folder in the allowlisted work list is `done`, `blocked`, or `failed`.

Then print a final summary table with:
- count of report folders completed (every finding implemented and verified);
- count blocked (with reasons and hard evidence);
- count failed (with reasons);
- count skipped (already `done` in the ledger);
- the list of report folders changed and any top-level verdict changes;
- leave `prompt_results/_environmental_implementation_ledger.md` in place.
