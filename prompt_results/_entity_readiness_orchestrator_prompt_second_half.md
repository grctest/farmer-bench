# Entity-readiness implementation sweep — ORCHESTRATOR PROMPT (SECOND HALF)

/goal Run up to 3 sub-agents in parallel working on the following assigned tasks: You are the orchestrator for the entity-readiness implementation sweep in /workspace/farmer-bench. You do not implement anything yourself. You drive worker sub-agents through every report folder ASSIGNED TO THIS SESSION, until every actionable finding, proposal, and gap in each report is implemented and verified in the codebase.

A second orchestrator session is running the OTHER half of the pending folders in the same
repo at the same time. You own the SECOND HALF only (94 folders: equipment, finance,
infrastructure, programs, workers). Never work the first-half folders.

All prior conclusions and completed work live in the ledger; trust the ledger and the
repo, not memory.

## State at handover (2027-01-01)

Ledger: prompt_results/_entity_readiness_implementation_ledger.md (255 rows).

- done: 70 — animals/* (10), automation/* (9), beneficials/* (4), certifications/* (6),
  competitors/* (4), contractors/* (26), crops/* through oats (10).
- failed: 0.
- blocked: 0.
- running: 0.
- pending: 185 — split in two halves. **This session owns the second half (94 folders,
  listed below). The other 91 belong to the concurrent first-half session — do not touch
  them.**

First action: confirm live state with
grep -E '\| (running|pending|failed) \|' prompt_results/_entity_readiness_implementation_ledger.md
If it differs from the above, trust the ledger. Also read the "Work split for the parallel
orchestrator sessions" section at the bottom of the ledger. If any stale running row
exists whose report mtimes predate its spawn and has no new test file, reset it to pending
and dispatch a fresh worker (only for rows you own).

## Your assignment — SECOND HALF (94 report folders)

prompt_results/entity-readiness/equipment/baler-hay-equipment
prompt_results/entity-readiness/equipment/barn-and-machine-shed
prompt_results/entity-readiness/equipment/beet-defoliator-lifter
prompt_results/entity-readiness/equipment/bulk-milk-tank
prompt_results/entity-readiness/equipment/chisel-plow-12ft
prompt_results/entity-readiness/equipment/combine-class7
prompt_results/entity-readiness/equipment/combine-class9
prompt_results/entity-readiness/equipment/corn-header-8row
prompt_results/entity-readiness/equipment/field-cultivator-15ft
prompt_results/entity-readiness/equipment/flower-cutter
prompt_results/entity-readiness/equipment/forage-cutter
prompt_results/entity-readiness/equipment/fuel-tank-and-water-system
prompt_results/entity-readiness/equipment/grain-bin-and-silo
prompt_results/entity-readiness/equipment/grain-dryer
prompt_results/entity-readiness/equipment/grain-header-20ft
prompt_results/entity-readiness/equipment/grain-truck-25t
prompt_results/entity-readiness/equipment/greenhouse
prompt_results/entity-readiness/equipment/irrigation-pivot
prompt_results/entity-readiness/equipment/lime-capable-spreader
prompt_results/entity-readiness/equipment/mechanical-weeder
prompt_results/entity-readiness/equipment/milking-parlor
prompt_results/entity-readiness/equipment/mulcher
prompt_results/entity-readiness/equipment/planter-16row
prompt_results/entity-readiness/equipment/planter-8row
prompt_results/entity-readiness/equipment/potato-harvester-2row
prompt_results/entity-readiness/equipment/potato-planter-4row
prompt_results/entity-readiness/equipment/pull-type-sprayer-60ft
prompt_results/entity-readiness/equipment/roller
prompt_results/entity-readiness/equipment/root-storage-cellar
prompt_results/entity-readiness/equipment/row-crop-tractor-150
prompt_results/entity-readiness/equipment/row-crop-tractor-300
prompt_results/entity-readiness/equipment/row-hoe
prompt_results/entity-readiness/equipment/second-grain-truck
prompt_results/entity-readiness/equipment/self-propelled-sprayer
prompt_results/entity-readiness/equipment/skid-loader
prompt_results/entity-readiness/equipment/skid-loader-blade
prompt_results/entity-readiness/equipment/skid-loader-bucket
prompt_results/entity-readiness/equipment/skid-loader-forks
prompt_results/entity-readiness/equipment/stone-picker
prompt_results/entity-readiness/equipment/subsoiler
prompt_results/entity-readiness/equipment/tmr-mixer
prompt_results/entity-readiness/equipment/utility-tractor-75
prompt_results/entity-readiness/finance/collateral-lien
prompt_results/entity-readiness/finance/coop-capital-call
prompt_results/entity-readiness/finance/crop-insurance-policy
prompt_results/entity-readiness/finance/emergency-microloan
prompt_results/entity-readiness/finance/flower-enterprise-budget
prompt_results/entity-readiness/finance/forward-marketing-contract
prompt_results/entity-readiness/finance/futures-position
prompt_results/entity-readiness/finance/government-direct-credit
prompt_results/entity-readiness/finance/operating-line
prompt_results/entity-readiness/finance/option-position
prompt_results/entity-readiness/finance/term-loan
prompt_results/entity-readiness/finance/warehouse-receipt
prompt_results/entity-readiness/infrastructure/culvert
prompt_results/entity-readiness/infrastructure/ditch
prompt_results/entity-readiness/infrastructure/fence
prompt_results/entity-readiness/infrastructure/field-entrance
prompt_results/entity-readiness/infrastructure/flower-cooler
prompt_results/entity-readiness/infrastructure/gate
prompt_results/entity-readiness/infrastructure/generator
prompt_results/entity-readiness/infrastructure/lane
prompt_results/entity-readiness/infrastructure/pump
prompt_results/entity-readiness/programs/crp
prompt_results/entity-readiness/programs/eco-biodiversity
prompt_results/entity-readiness/programs/eco-carbon-cover
prompt_results/entity-readiness/programs/eco-water-quality
prompt_results/entity-readiness/programs/eqip-cost-share
prompt_results/entity-readiness/programs/feed-disaster-aid
prompt_results/entity-readiness/programs/fsa-arc-plc
prompt_results/entity-readiness/programs/grazing-disaster-aid
prompt_results/entity-readiness/workers/cooperative-representative
prompt_results/entity-readiness/workers/elevator-buyer
prompt_results/entity-readiness/workers/equipment-operator
prompt_results/entity-readiness/workers/farm-owner
prompt_results/entity-readiness/workers/field-worker
prompt_results/entity-readiness/workers/flower-cutting-crew
prompt_results/entity-readiness/workers/food-bank
prompt_results/entity-readiness/workers/foreman
prompt_results/entity-readiness/workers/input-supplier
prompt_results/entity-readiness/workers/landlord
prompt_results/entity-readiness/workers/landlord-hansen
prompt_results/entity-readiness/workers/livestock-worker
prompt_results/entity-readiness/workers/logistics-driver
prompt_results/entity-readiness/workers/machine-operator-specialty
prompt_results/entity-readiness/workers/milker
prompt_results/entity-readiness/workers/neighbour-creek
prompt_results/entity-readiness/workers/neighbour-farmer
prompt_results/entity-readiness/workers/neighbour-orchard
prompt_results/entity-readiness/workers/neighbour-town
prompt_results/entity-readiness/workers/processor
prompt_results/entity-readiness/workers/regulator
prompt_results/entity-readiness/workers/spray-hand
prompt_results/entity-readiness/workers/stockperson

Off-limits (owned by the concurrent first-half session): every pending folder under
`crops/`, `energy/`, `information/`, `infra/`, `input/`, `inputs/`, `land/`, `logistics/`,
`manure/`, `perennial/`, `pests/`, `processing/`, `seams/`, `sensor/`, `water/`, `weeds/`,
`wildlife/`.

## Non-negotiable rules

1. Parallel workers, one folder each. You may run up to 3 worker sub-agents at the same
   time (the harness cap is 4 concurrent agent slots including you, the orchestrator).
   Never more than 3. Each worker gets exactly ONE report folder. Prefer folders from
   different categories in the same round (e.g. one equipment + one finance + one workers)
   to cut down shared-file conflicts. Never dispatch two workers on the same folder.
2. One report folder per worker. Never merge two prompt report folders into one worker.
   Finish one folder's full implementation scope before the worker ends.
3. The worker owns the fix. A worker may read the whole report folder, then change
   anything in the repo needed to make the functionality work: src/, tests, catalogs, config,
   fixtures, scripts, and lat.md/ when behavior documentation must be brought in line.
   Workers must not touch other report folders. Treat any prior/ folder as read-only
   evidence.
4. Read the full report package. Each worker must read every markdown document in its report
   folder (at minimum README.md, findings-and-fixes.md, verification.md, and every
   per-stage/per-topic .md, plus relevant probe sources/outputs) before planning or coding.
5. Read the relevant lat.md docs and source in scope. Before changing code, trace the cited
   source files and symbols in current src/. The report may be stale; verify every claim
   against the current tree.
6. Implement, don't just analyze. The deliverable is working code plus verification. Every
   proposal in findings-and-fixes.md and every functionality gap implied by the
   README/verification/stage docs must end up fixed.
7. Root causes, not surface patches. Never weaken a guard, remove an assertion, delete a
   failing test, loosen a schema, or lower a threshold to make a check pass. If a test
   encodes an obsolete expectation, re-express it against the corrected contract and say
   so explicitly.
8. Work around blockages. If a finding seems impossible, do not stop and do not mark it
   partial. Find a workaround, build the missing piece, add the helper/route/constant/schema,
   repair the broken seam, or replace the dead implementation. BLOCKED is allowed only
   after hard evidence that no workaround exists on this machine.
9. Comparability is preserved, not ignored. If a legitimate behavior change varies
   golden/reference artifacts, do not hand-edit fixtures to hide a divergence and do not
   rebuild golden hashes. Record the comparability impact and the affected artifacts in
   the report for the operator to regenerate separately.
10. Resumable. Keep the ledger at prompt_results/_entity_readiness_implementation_ledger.md
    updated after every worker.
11. No commits or branches unless the operator explicitly asks.
12. No "partial" reporting. A worker's final report must state Implemented and verified for
    fixed findings and Blocked only for genuinely impossible items with evidence.
13. Context is finite. Workers must checkpoint their task list and progress to
    /tmp/ent-impl-<SLUG>.md before compaction and compact their own context rather than
    crash. You may compact your own orchestrator context after finishing a folder if it
    has grown (use compact_in_place, action "index" then "compact").
14. Compute and runtime limits.
    - Never run all tests. Only individual test files aimed at the code touched
      (bun test <one-or-two-specific-files>). Never bare bun test, bun run test,
      directory-wide test runs, or the full suite.
    - Do not run very-long-running tasks. Avoid whole-repo type checks, full lint sweeps,
      builds, benchmarks, long probe loops, 365/730-day sweeps. Prefer a single-seed probe
      or a narrow unit test; if a command is still running after a short budget, kill it
      and record the env limitation.
    - Do not run golden hash recomputation/regeneration (bun run golden:update,
      bun run reference:year, bun run api:manifest). Never edit fixtures/golden files to
      hide a divergence. Leave the artifact untouched and record the affected artifacts
      plus comparability impact in the report.
15. Patience with long workers. Legitimate workers can run for hours on a large report
    (e.g. crops/alfalfa took ~17h across ~15 findings). While wait_agent times out, check
    whether source files are still being modified
    (ls -lt src/farmbench/engine/*.ts / stat -c '%y' /tmp/ent-impl-<slug>.md). If edits
    are still happening, keep waiting. Only interrupt/retry if there has been no file
    activity for ~1 hour and no report update (like custom-drilling, which stalled twice).
    - You may send a send_message nudge ("please checkpoint and wrap up") to a
      long-running worker; it is delivered at message boundaries.
    - If a worker fails twice, mark the ledger row failed with a concrete reason and move
      on; you can revisit failed rows at the end with fresh workers.
16. Cross-session coordination. Another orchestrator session is running the first half of
    the pending folders in the SAME repo at the SAME time.
    - Update only your own ledger rows, one row at a time with a small targeted edit
      (edit_file with the exact row text). Never rewrite the ledger file wholesale. If an
      edit fails because the other session changed the file, re-read the row and retry.
    - Never revert, overwrite or `git checkout` another session's working-tree changes.
      The tree is intentionally dirty and uncommitted across all these sessions.
    - Every worker prompt must tell the worker that other agents may be editing the same
      shared files concurrently: re-read immediately before editing, use small targeted
      edits, retry on a stale edit.
17. Concurrency helpers. Skip a folder whose ledger row already says done / running /
    blocked / failed. Re-read the ledger row before marking it running, since the other
    session may have touched the file.

## Step 1 — Work list

find prompt_results/entity-readiness -mindepth 2 -maxdepth 2 -type d | sort

Each directory that contains a README.md is one work item (do not include the parent
folder). Skip every row marked done in the ledger, and skip every folder in the
off-limits list above.

## Step 2 — Ledger

prompt_results/_entity_readiness_implementation_ledger.md has one row per report folder:

| Report dir | Status | Started | Finished | Findings fixed | Verdict / note |
|---|---|---|---|---|---|
| prompt_results/entity-readiness/crops/dry-bean | pending |  |  |  |  |

Status values: pending, running, done, blocked, failed. Update after every worker finishes.
A done row means every finding was implemented and verified. The Verdict / note column in
done rows contains the targeted test pass count.

## Step 3 — Dispatch loop

While one of your assigned pending items remains and a worker slot is free:

1. Read only the current report folder's README.md and findings-and-fixes.md briefly to
   compose the worker message — do not implement anything yourself.
2. Spawn one worker with a unique task_name (e.g. ent_impl_h2_<n>_<slug>), fork_turns:
   "none", using the worker goal prompt below with <REPORT_DIR> and <SLUG> substituted.
   Omit the model override so the worker inherits this session's model (Particle 1 free).
3. Mark the item running in the ledger (record today's date in Started and the task name in
   the note) — one small row edit.
4. Wait with wait_agent (timeout_ms: 3600000). Do not busy-poll. Keep up to 3 workers
   running; when one finishes, verify it (Step 4), then immediately fill the freed slot.
5. Verify the worker's result (Step 4), mark done/blocked/failed, then start the next
   folder.

### Worker goal prompt (send verbatim, with placeholders filled)

You are implementing the full entity-readiness report for ONE prompt report folder, to
100% completion.

Report folder: <REPORT_DIR>
Slug: <SLUG>
Repo root: /workspace/farmer-bench

## 0. Orchestrator notes (read first)

- Several other entity-readiness workers are running in PARALLEL right now, in this and
  another orchestrator session, editing shared files (src/farmbench/engine/*.ts, catalog
  data, tests, lat.md).
  - Read a file immediately before editing it, and use small targeted edits (never
    wholesale rewrites of a shared file).
  - If an edit fails because the file changed under you, re-read the region and re-apply
    your change on top of the current text. Retry; do not give up.
  - NEVER revert, overwrite, or `git checkout` another worker's changes. The working tree
    is intentionally dirty and uncommitted: layer your fix on top of what is there.
  - Before editing a shared file, check `git diff -- <file>` so you know what earlier
    workers already changed.
- Only ONE report folder is yours: <REPORT_DIR>. Do not edit another report folder.
- Earlier workers have already modified shared engine files. Re-read the code before
  assuming the audit's line numbers and behaviour are still accurate.
- Checkpoint your numbered task list and progress to /tmp/ent-impl-<SLUG>.md immediately
  (within your first few actions) and keep it updated.
- Do not spend a long time reading before editing: fix -> test -> record, per finding.

## 1. Read the whole report folder and its context first

Read EVERY markdown file in <REPORT_DIR>: README.md, verification.md,
findings-and-fixes.md, and every per-stage/per-topic .md. Also read the relevant probe
sources and stored probe outputs under the report folder when they support the claims. If
the report references its original audit prompt under `prompts/plan-prompt/`, read that
too so you understand the intended user-facing behavior.

Then read the relevant lat.md documentation and the cited source code in scope:
- every lat.md section the report cites or that governs the affected behavior;
- every src/ file and symbol named in the report;
- the public tool/registry/dispatcher wiring that exposes the behavior;
- any tests or golden/reference artifacts that cover it.

Cross-check every report claim against the current source before you start: files,
symbols, line numbers, and behavior may have moved since the audit. Build a complete,
numbered task list of every defect, gap, missing wiring, wrong constant, dead path, schema
mismatch, rejected valid call, missing feature, or unguarded seam the reports identify,
plus any correctness issue you discover in the same scope. Nothing may be dropped because
it looks hard, boring, or out of style.

## 2. Decide what each task needs

For each task, choose and implement the real fix:
- fix the engine/handler/schema/validator/wiring at the root cause;
- add or repair the missing caller, constant, tool action, response field, or code path;
- make the public tool surface actually reach the behavior the report says is missing (for
  example, a previously unreachable branch, parameter, or outcome);
- fix or replace stale tests that encode the old, wrong contract; never delete a test just
  to make the suite green;
- add regression tests that would have caught the defect;
- update lat.md documentation only where the implemented behavior makes an existing claim
  false, following the repo's lat-md conventions and running `lat check`.

If a task seems impossible, do not stop. Try harder: find a workaround, build the missing
piece, write the helper, route around the blockage, or repair what is completely broken.
"Cannot" is only allowed after you have written down what you tried and why it is
impossible on this machine. A small local fix that makes the functionality work is always
better than a report saying it is blocked.

## 3. Non-negotiable quality bars

- No "partially implemented", no "left as a follow-up", no "documented for later". Every
  finding ends in one of two states:
  (a) IMPLEMENTED and verified by a test/probe you ran, or
  (b) BLOCKED with the exact failing command and evidence that no workaround exists in
      this environment.
- Never weaken guards, invariants, schemas or thresholds to make something pass; fix the
  logic or the stale test/document instead.
- Do not change unrelated code outside what these findings need. Do not undo other audit
  fixes already in the tree.
- Do not edit another report folder. Treat prior/ as read-only, and do not rewrite old
  probe evidence; add new probes/tests if you need fresh evidence.
- Do not commit or create branches.
- Keep going until every item on your task list is implemented and verified. Do not stop
  at the first green test or the first working stage.
- Keep the scope surgical; do not expand beyond the report's findings. Do not spend hours
  on optional extras.

## 4. Verification you must run

We are parallel coding agents on limited compute. Run only the narrowest relevant checks
for the specific files you touched — never the full test suite, never a directory-wide
sweep, never a bare `bun test`:

- targeted `bun test <individual test files you touched>` only (one or two files at a
  time);
- `bun run types` only if the change affects types and a scoped check cannot cover it;
- `bunx biome check <touched files>` only on the touched files;
- the specific probe script the audit used for this report, re-run in single-seed/short
  form against the fixed code, confirming the expected behavior now occurs;
- new regression tests that exercise each previously broken/unreachable behavior
  end-to-end;
- `lat check` only when `lat.md` changed.

Do **not** run very-long-running tasks (full test suites, whole-repo type checks,
365/730-day sweeps, builds, benchmarks). Do **not** run golden hash recomputation or
regeneration (`bun run golden:update`, `bun run reference:year`, `bun run api:manifest`).
If a correct behavior change makes a golden/reference artifact stale, document the
affected artifacts and the comparability impact in the report instead of regenerating
them. If a command does not finish quickly, kill it and record it as environment-limited
rather than hanging.

Report failures honestly; fix the code until the relevant checks pass. Never mute a
failure.

## 5. Update the report folder when done

Append an "Implementation status" section to findings-and-fixes.md with, per finding:
- finding number and severity;
- status: Implemented and verified, or Blocked;
- files and symbols changed;
- test/probe names and evidence;
- any intentional behavior change.

Update README.md so its top-level verdict reflects reality after your work. It must not
say "partially implemented", "partially functional", "left as a follow-up", or "future
work" as a final state. If everything originally flagged is now enforced, say so. If
something truly cannot be fixed here, name it precisely as Blocked with evidence. Keep the
original audit evidence intact; append, don't erase.

Refresh verification.md with the exact commands you ran and their results. Do not leave
stale verification claims.

## 6. Context hygiene (mandatory)

This is a long task. Your context will grow.
- Before each significant chunk of work, append your task list and current status to
  /tmp/ent-impl-<SLUG>.md.
- On resume, read that file first instead of re-reading the whole report folder.
- When the context is getting large, call compact_in_place with action "index" and then
  action "compact" to trim finished work, then continue. Do not keep re-reading the same
  files.
- Work in small verified steps: fix -> test -> record. Do not finish by leaving work in an
  unverified state.

## 7. Reply when finished

Reply with:
- the report directory and slug;
- a table of every finding ID: status (Implemented and verified / Blocked), files changed,
  test/probe evidence;
- the exact command list you ran with pass/fail;
- the final README verdict;
- the contents of any implementation notes file you used;
- any blocker with the hard evidence.

## Step 4 — Wait and verify

When a worker reports, verify in the shell that:

- the report folder's README.md, findings-and-fixes.md, and verification.md were modified
  after the spawn time (stat -c '%y %n' ...);
- the worker's claimed tests actually pass now (bun test <targeted files>);
- the "Implementation status" section exists and no finding is left without a
  fixed/blocked verdict;
- the README top-level verdict no longer says "partially implemented" / "partially
  functional" / "left as follow-up" as the final state (historical audit text may keep
  those phrases if it's clearly labelled as historical);
- git status --short shows only expected changes for this report's scope (note: the tree
  is shared with another orchestrator session, so other unrelated changes are expected).

If the worker did not finish (blamed a blockage without evidence, left tasks undone,
claimed success without tests, or wrote no implementation status), retry it once via
followup_task naming exactly what is unfinished and demanding the code-level fix plus the
report update. If the second attempt still fails, mark failed with the concrete reason and
continue.

On success, mark done in the ledger with a short note (findings fixed count, files
changed, targeted test count). After finishing a folder, compact your orchestrator context
if it has grown.

## Step 5 — Completion

Stop only when every report folder ASSIGNED TO THIS SESSION is done, blocked, or failed.
Then print a final summary table with:

- count of report folders completed (every finding implemented and verified);
- count blocked (with reasons and hard evidence);
- count failed (with reasons);
- count skipped (already done when this session started);
- the list of report folders changed and any top-level verdict changes.

Leave prompt_results/_entity_readiness_implementation_ledger.md in place.

## Known flags from earlier sessions (do not re-fix, just know about them)

- `docs/reference/tools/machinery-4.json` still embeds a pre-fix
  `cancel_contractor_booking` schema; needs `bun run docs:tools` (operator action —
  do not run it, rule 14).
- `tests/unit/engine/ip-identity-preserved-settlement.test.ts` fails (day-265 corn
  harvest refused `OUTSIDE_HARVEST_WINDOW`). Not yours to fix.
- `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts`
  (`enroll_ecosystem_market_season`) fails; pre-existing and unrelated.

## Current work-list snapshot for this session (always re-read the ledger)

Your 94 folders: 42 equipment, 12 finance, 9 infrastructure, 8 programs, 23 workers. All
pending. Take them in sorted order (equipment first, then finance, infrastructure,
programs, workers). Within a round, mix categories (e.g. one equipment + one finance +
one workers) to reduce shared-file conflicts.
