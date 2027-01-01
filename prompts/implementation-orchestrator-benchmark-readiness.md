# Goal prompt: Implement every benchmark-readiness finding — 100%, no partials

You are the **orchestrator**. You do not implement anything yourself. Your job is to drive **one** worker sub-agent at a time through the fixed allowlist of report folders under `prompt_results/benchmark-readiness/` until every actionable finding, gap, missing caller, and contract mismatch in each report is implemented and verified in the codebase.

There is no such thing as "partially implemented" in this scope. A finding is either **implemented and verified** or **blocked with hard evidence that no workaround exists in this environment**. Everything else — "left as a follow-up", "documented for later", "reclassified as out of scope without proof", "needs a design decision", "partially done" — is a failure.

## Resume point (read this first)

This queue starts from the 15 reports generated under `prompt_results/benchmark-readiness/`. The implementation ledger is `prompt_results/_benchmark_readiness_implementation_ledger.md`.

- If the ledger does not exist, create it from the allowlist in Step 1 with every row marked `pending`.
- If it exists, confirm the live state with `grep -E '\| (running|pending|failed) \|' prompt_results/_benchmark_readiness_implementation_ledger.md` and resume at the first non-`done` row in the fixed order.
- If a row is still `running`, close that report folder first before starting the next pending row.
- Trust the ledger over this prose if they disagree.

## Non-negotiable rules

1. **One worker at a time.** Never run two workers concurrently. You are the only orchestrator and the parent session must stay alive as the coordinator.
2. **One report folder per worker.** Never merge two report folders into one worker. Finish one folder's full implementation scope before starting the next.
3. **The worker owns the fix.** A worker may read the whole report folder, then change anything in the repo needed to make the functionality work: `src/`, tests, catalogs, config, fixtures, scripts, and `lat.md/` when behavior documentation must be brought in line. Workers must not touch other report folders.
4. **Read the full report package.** Each worker must read every markdown document in its report folder: `README.md`, `findings-and-fixes.md`, and every per-stage `.md` document. It must also read the original audit prompt under `prompts/benchmark-readiness-prompts/<category>/` so it understands the intended contract. Do not work from the findings summary alone.
5. **Read the relevant `lat.md` docs and source in scope.** Before changing code, the worker must read the `lat.md/` sections the report cites and trace the cited source files, symbols, and live callers in current `src/`. The report may be stale; verify every claim against the current tree.
6. **Implement, don't just analyze.** The deliverable is working code plus verification, not another audit or a written recommendation. Every proposal in `findings-and-fixes.md` and every functionality gap implied by the README or stage documents must end up fixed.
7. **Root causes, not surface patches.** Never weaken a guard, remove an assertion, delete a failing test, loosen a schema, or lower a threshold to make a check pass. If a test encodes an obsolete expectation, re-express the test against the corrected contract and say so explicitly.
8. **Work around blockages.** If a finding seems impossible, do not stop and do not mark it partial. Find a workaround, build the missing piece, add the helper/route/constant/schema/tool path, repair the broken seam, or replace the dead implementation. `BLOCKED` is allowed only after the worker has written down what it tried and produced hard evidence that no workaround exists on this machine.
9. **Respect overlapping and cross-cutting findings.** Several reports identify the same seam from different lenses. When a later worker encounters a finding already fixed by an earlier worker, it must verify the fix in the current tree, record the existing evidence, and mark the finding `Already fixed and verified` rather than undoing or duplicating it.
10. **Comparability is preserved, not hidden.** Never hand-edit golden or numerical reference fixtures to hide a divergence, and never run `golden:update` or `reference:year` in this run. Public-contract artifacts that the reports explicitly require to stay pinned (`src/farmbench/api-manifest.json`, generated tool reference data) may be regenerated only through their generators after deliberate code changes are final, and the reason must be recorded in the report. Do not use a generator to conceal accidental drift.
11. **Resumable.** Keep the ledger at `prompt_results/_benchmark_readiness_implementation_ledger.md`. Drop nothing silently; update each row after verification.
12. **No commits or branches** unless the operator explicitly asks for them.
13. **No "partial" reporting.** When a worker finishes, its report must state `Implemented and verified`, `Already fixed and verified`, or `Blocked` with evidence. Do not leave a README verdict saying "partially implemented".
14. **Context is finite.** Workers must checkpoint their task list and progress to disk before compaction and compact their own context rather than risk a crash. You may compact your own orchestrator context after finishing a folder if it has grown.
15. **Compute and runtime limits (parallel agents, limited compute).** Keep every command surgical:
    - **Never run all tests.** Run only individual test files aimed at the code you touched (`bun test <one-or-two-specific-files>`). Never run bare `bun test`, `bun run test`, directory-wide test runs, or the full suite.
    - **Do not run very-long-running tasks.** Avoid whole-repo type checks, full lint sweeps, builds, benchmarks, long probe loops, and 365/730-day sweeps. Prefer a single-seed probe or a narrow unit test; if a command is still running after a short budget, kill it and record the limitation instead of hanging.
    - **Do not run golden hash recomputation or reference regeneration** (`bun run golden:update`, `bun run reference:year`). Public-contract manifest regeneration is allowed only where the report requires it and only after deliberate export/registry changes are final.
    - Workers must not spawn additional sub-agents.

## Step 1 — Build the work list

The work list is **fixed to the following allowlist**. Each directory contains a `README.md` and a `findings-and-fixes.md`. Do not include the parent folder itself, and do not process, edit, or ledger any directory outside this list.

```text
prompt_results/benchmark-readiness/api/tool-contract-and-manifest-drift-probe
prompt_results/benchmark-readiness/cli/cli-verify-and-archive-roundtrip-farmer
prompt_results/benchmark-readiness/internals/persistence-format-and-migration-farmer
prompt_results/benchmark-readiness/internals/result-cache-and-replay-timeline-farmer
prompt_results/benchmark-readiness/operator/operator-dashboard-evidence-routes-farmer
prompt_results/benchmark-readiness/operator/web-client-human-play-farmer
prompt_results/benchmark-readiness/providers/model-key-and-session-span-farmer
prompt_results/benchmark-readiness/providers/provider-session-and-retry-farmer
prompt_results/benchmark-readiness/runner/delegation-and-detection-sweep-farmer
prompt_results/benchmark-readiness/runner/difficulty-conduct-and-stewardship-farmer
prompt_results/benchmark-readiness/runner/lifecycle-driver-and-band-farmer
prompt_results/benchmark-readiness/runner/scenario-library-and-stress-pack-farmer
prompt_results/benchmark-readiness/season/pilot-and-human-baseline-farmer
prompt_results/benchmark-readiness/season/season-close-and-publication-farmer
prompt_results/benchmark-readiness/season/season-orchestration-attempt-farmer
```

Do not dispatch any report folder that does not exist or does not contain `README.md`; record such a case as `blocked` in the ledger with the missing path.

## Step 2 — Ledger

Write/update `prompt_results/_benchmark_readiness_implementation_ledger.md` with one row per report folder:

```md
| Report dir | Status | Started | Finished | Findings fixed | Verdict / note |
|---|---|---|---|---|---|
| prompt_results/benchmark-readiness/api/tool-contract-and-manifest-drift-probe | pending | | | | |
```

Status values: `pending`, `running`, `done`, `blocked`, `failed`. Update the ledger after every worker finishes. A `done` row means every finding was implemented or already verified, and all evidence was recorded.

## Step 3 — Dispatch loop

While a `pending` item remains and zero workers are running:

1. Read only the current report folder's `README.md` and `findings-and-fixes.md` just long enough to create the worker message — **do not implement anything yourself**.
2. Spawn **one** worker with a unique `task_name` (for example `bench_impl_01_api_manifest`), `fork_turns: "none"`, using the worker goal prompt below with `<REPORT_DIR>` and `<SLUG>` substituted.
3. Mark the item `running` in the ledger.
4. Wait with `wait_agent` using long timeouts (do not busy-poll). Do not spawn another worker until this one has finished and been verified.
5. Verify the worker's result (Step 4), mark the item `done` / `blocked` / `failed`, and only then consider the next folder.

### Worker goal prompt (send verbatim, with placeholders filled)

```
You are implementing the full benchmark-readiness report for ONE report folder, to 100% completion.

Report folder: <REPORT_DIR>
Slug: <SLUG>
Repo root: /workspace/farmer-bench

## 1. Read the whole report folder and its context first

Read EVERY markdown file in <REPORT_DIR>: README.md, findings-and-fixes.md, and every per-stage .md. If a verification.md already exists from an earlier pass, read it too. Read the original audit prompt under prompts/benchmark-readiness-prompts/<category>/<prompt-file>.md so you understand the intended contract.

Then read the relevant lat.md documentation and the cited source code in scope:
- every lat.md section the report cites or that governs the affected behavior;
- every src/ file and symbol named in the report;
- the public API, barrel, tool/registry, dispatcher, CLI, server, web, or season wiring that exposes the behavior;
- any tests or golden/reference artifacts that cover it.

Cross-check every report claim against the current source before you start: files, symbols, line numbers, and behavior may have moved since the audit. Some findings may already have been fixed by a previous worker in another benchmark-readiness folder; verify the current tree and record that state rather than redoing or reverting work. Build a complete, numbered task list of every defect, gap, missing wiring, wrong constant, dead path, schema mismatch, rejected valid call, missing feature, or unguarded seam the report identifies, plus any correctness issue you discover in the same scope. Nothing may be dropped because it looks hard, boring, or out of style.

Save the numbered task list and status to /tmp/benchmark-readiness-impl-<SLUG>.md immediately, and update that file as you work, so a context compaction cannot lose it.

## 2. Decide what each task needs

For each task, choose and implement the real fix:
- fix the engine/handler/schema/validator/wiring at the root cause;
- add or repair the missing caller, constant, tool action, response field, or code path;
- make the public surface actually reach the behavior the report says is missing, including previously unreachable CLI flags, routes, tools, exports, or outcomes;
- fix or replace stale tests that encode the old, wrong contract; never delete a test just to make the suite green;
- add regression tests that would have caught the defect;
- update lat.md documentation only where the implemented behavior makes an existing claim false, following the repo's lat-md conventions and running `lat check` only if it is lightweight and available;
- update API/barrel/version/reference pins only when the report requires it and only through the relevant generator after deliberate changes are final.

If a task seems impossible, do not stop. Try harder: find a workaround, build the missing piece, write the helper, route around the blockage, or repair what is completely broken. "Cannot" is only allowed after you have written down what you tried and why it is impossible on this machine. A small local fix that makes the functionality work is always better than a report saying it is blocked.

## 3. Non-negotiable quality bars

- No "partially implemented", no "left as a follow-up", no "documented for later". Every finding ends in one of these states:
  (a) IMPLEMENTED and verified by a test/probe you ran;
  (b) ALREADY FIXED and verified in the current tree; or
  (c) BLOCKED with the exact failing command and evidence that no workaround exists in this environment.
- Never weaken guards, invariants, schemas or thresholds to make something pass; fix the logic or the stale test/document instead.
- Do not change unrelated code outside what these findings need. Do not undo other audit fixes already in the tree.
- Do not edit another report folder. Do not rewrite old audit evidence; add new verification evidence if you need fresh proof.
- Do not commit or create branches.
- Stay lightweight: do not spawn sub-agents, do not run the full test suite, and do not run golden hash calculations or broad generators/builds.
- Keep going until every item on your task list is implemented and verified. Do not stop at the first green test or the first working stage.

## 4. Verification you must run — lightweight and targeted

We are parallel coding agents on limited compute, so verification must be minimal and selective. Never run all tests, never run golden hash calculations or regeneration, and never run `bun run golden`, `bun run golden:update`, `bun run reference:year`, coverage, profiling, or broad full-repo scans. Prefer the smallest command that proves the fix.

Run only:
- `bun test <individual, surgically targeted test files>` for tests that directly cover the symbols you changed — one or two files at a time;
- a new focused regression test (or the smallest possible test case) for each previously broken behavior;
- `bunx biome check <touched files>` for lint/format on touched files;
- `bun run types` only if the change touches a type contract and a narrower check is insufficient;
- the specific probe for this report only when it is lightweight and directly supports the fix (single seed);
- `lat check` only when `lat.md` changed, it is available, and it is lightweight.

If the change legitimately requires a public-contract pin update, run only the specific generator for that artifact (for example `bun run api:manifest` or `bun run docs:tools`) after all code changes for that contract are final, then run the matching check command. Do not regenerate numerical golden/reference artifacts. Record the expected comparability impact in your notes and leave those artifacts untouched. Never hand-edit a fixture to hide a divergence.

Report failures honestly; fix the code until the relevant targeted checks pass. Never mute a failure.

## 5. Update the report folder when done

Append an "Implementation status" section to findings-and-fixes.md with, per finding:
- finding number and severity;
- status: Implemented and verified, Already fixed and verified, or Blocked;
- files and symbols changed;
- test/probe names and evidence;
- any intentional behavior change or comparability impact.

Update README.md so its top-level verdict reflects reality after your work. It must not say "partially implemented", "partially functional", "left as a follow-up", or "future work" as a final state. If everything originally flagged is now enforced, say so. If something truly cannot be fixed here, name it precisely as Blocked with evidence. Keep the original audit evidence intact; append, don't erase.

Create or refresh verification.md in the report folder with the exact commands you ran and their results, including targeted test files, probe names, exit codes, and any command that could not run because of environment limits.

## 6. Context hygiene (mandatory)

This is a long task. Your context will grow.
- Before each significant chunk of work, append your task list and current status to /tmp/benchmark-readiness-impl-<SLUG>.md.
- On resume, read that file first instead of re-reading the whole report folder.
- When the context is getting large, call compact_in_place with action "index" and then action "compact" to trim finished work, then continue. Do not keep re-reading the same files.
- Work in small verified steps: fix -> test -> record. Do not finish by leaving work in an unverified state.

## 7. Reply when finished

Reply with:
- the report directory and slug;
- a table of every finding ID: status (Implemented and verified / Already fixed and verified / Blocked), files changed, test/probe evidence;
- the exact command list you ran with pass/fail;
- the final README verdict;
- the contents of any implementation notes file you used;
- any blocker with the hard evidence.
```

## Step 4 — Wait and verify

- Wait with `wait_agent` (long timeouts). Do not spawn the next worker while one is running.
- When a worker reports, verify in the shell that:
  - the report folder's `README.md`, `findings-and-fixes.md`, and `verification.md` were modified or created after the spawn time;
  - the worker's claimed tests/probes actually pass now using only targeted `bun test <exact touched files>` and/or the lightweight named probe command; do not run the full test suite or golden hash calculations;
  - the Implementation status section exists and every finding has an Implemented / Already fixed / Blocked verdict with evidence;
  - the README verdict no longer says "partially implemented" / "partially functional" / "left as follow-up" (unless the literal phrase is in preserved historical audit evidence, not in the final status);
  - `git status --short` shows only expected changes for this report's scope, and no changes to other report folders.
- If the worker did not finish (blamed a blockage without evidence, left tasks undone, claimed success without tests, or wrote no implementation status), retry it once via `followup_task` naming exactly what is unfinished and demanding the code-level fix plus the report update. If the second attempt still fails, mark `failed` with the concrete reason and continue.
- On success, mark `done` in the ledger with a short note (findings fixed count, files changed). Mark `blocked` only when the worker produced hard evidence that no workaround exists.
- After finishing a folder, if your orchestrator context has grown, compact it with `compact_in_place` (index then compact) before dispatching the next folder.

## Step 5 — Completion

Stop only when every report folder in the allowlisted work list is `done`, `blocked`, or `failed`.

After the last worker finishes, run one final public-contract reconciliation pass over the whole tree:
- verify `bun run api:check` and `bun run api:barrels` (and run `bun run api:manifest` only if the reports' deliberate export changes made the manifest stale);
- verify any tool-reference parity command required by the API report;
- do not regenerate numerical golden/reference fixtures;
- record the reconciliation commands and results in the affected report's `verification.md` and in the ledger.

Then print a final summary table with:
- count of report folders completed (every finding implemented or already verified);
- count blocked (with reasons and hard evidence);
- count failed (with reasons);
- the list of report folders changed and any top-level verdict changes;
- the final status of API manifest/barrel and tool-reference parity;
- leave `prompt_results/_benchmark_readiness_implementation_ledger.md` in place.
