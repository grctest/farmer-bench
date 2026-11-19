# 01 — Verification of v1 findings

Verdicts from independent re-traces. "CONFIRMED" means the exact mechanism and lines check out; "CORRECTED" means the area is real but the mechanism/severity needs revision; "REFUTED" would mean the claim is wrong (none fully refuted).

## Tool-call wiring (F-01…F-10)

- **F-01 CONFIRMED.** `providers/prompt.ts:69-70` declares `includeToolSignatures?`; `:176-182` renders signatures only when `=== true`; `renderToolSignatures` at `:306-338`. The sole runtime `buildDayPrompt` call (`providers/session.ts:493-514`) omits the option. Repo-wide `includeToolSignatures` hits: only `prompt.ts:70,176`. No setter anywhere in `src/`.
- **F-02 CONFIRMED.** `tools/registry.ts:214-230` builds `{key: {}}` per-key schemas with no `required`; `:232-254` `REQUIRED_TOOL_ARGS` covers only 6 tools; `:291-318` flags the rest `inputSchemaGenerated: true`. `runner/tool-validation.ts:43-49` returns `{ok:true}` when that flag is set. `input-schema-fallbacks.ts:11-13` + JSON: 282 tools, 1636 keys; hand-written `inputSchema:` hits in `tools/registry/`: 8. ~95–96% generated.
- **F-03 CONFIRMED (design fact).** `engine/clock.ts:20-49` night `maxRounds = 0`, non-interactive; `providers/session.ts:473-489` iterates `DAY_PHASES` including night, whose inner loop cannot execute; backstop `end_phase` at `:928-936` auto-advances night→morning. No night-exclusive tools exist (night-coded tools are all phase `'*'`).
- **F-04 CORRECTED (see below).** The round-budget theft claim is wrong: `runner/dispatcher.ts:562-564` resets `roundsUsed`/`reflectionRoundsUsed` on entering reflection, and `:884-909` resets both on `end_day` out of reflection. Morning budget survives. What survives is a prompt/phase mismatch (F-13).
- **F-05 CONFIRMED (location corrected).** The gate is in `runner/dispatcher.ts:796-812` (`invokeToolCore`), not `invoke-guards.ts`. Six tools carry `prerequisite: 'livestock'` (`tools/livestock/livestock.ts:12,18`; `tools/registry/animal-care.ts:184,188,481,485,536,540,713,717,818,822`). `engine/active-domains.ts:11-15` requires `state.livestock.length > 0`. The `available()` mechanism exists (`tools/registry-types.ts:45`; `tools/registry.ts:368-375`) but none of the six use it.
- **F-06 CONFIRMED.** `engine/owner-exposure.ts:137-143` maps `bin_entry`/`spray_field`/`harvest_field`/`manage_livestock` to capabilities; `runner/dispatcher.ts:779-794` rejects with `OWNER_CAPABILITY_BLOCKED`; injury fields at `engine/wellbeing-system.ts:308-346`, surfaced by `ownerStatusPayload` at `:431-460`.
- **F-07 CONFIRMED as stated.** Idempotency keyed by `callId` alone (`runner/dispatcher.ts` lines cited in v1); 3-strike lock at `:1051-1056`. Native adapters emit no `callId`.
- **F-08 CONFIRMED.** `tools/registry/foundation.ts:118-126` + `:397-427`: 9 placeholders, 8 wired, only `get_season_manifest` left `placeholder: true` / `NOT_IMPLEMENTED`.
- **F-09 CONFIRMED.** `cli/commands/run.ts:12-62` flags; `:19-24` driver enum; `:79-81` default `noop_loop`; no `--model`/`--provider` in `cli/`. Header line 1 disclaims AI evaluation.
- **F-10 CONFIRMED as stated.** `runner/dispatcher.ts:1097-1110` throw on >12 calls / misplaced `end_phase|end_day`; `providers/session.ts:817-866` converts to day-ending outcomes.

## Delegation and labor (D-01…D-09)

- **D-01 CONFIRMED, stronger.** `engine/delegation.ts:210-212`: `seeded = advanceStandingDuties(state, seed)`; `tasks = seeded.taskAssignments`; `if (tasks === undefined) return seeded` is the only preserving path. Line 247 `return changed ? {...state, ...} : state` discards `seeded` on **both** branches. `workforce.ts:267-315` writes care ledgers/completions/`lastDone` that are lost. Callers: `labor-system.ts:545,872`.
- **D-02 CONFIRMED on all sub-claims.** `engine/delegation.ts:415-438` stamps `operatorId` without status change; `engine/scheduler/work-orders.ts:481-493` nulls it (`:490`); `tools/registry-work-order-activation.ts:73-80` honors it only when `reserved`; `engine/scheduler/index.ts:415-417` (+ `work-orders.ts:1144,1168,1170`) scans only `queued`; preference at `scheduler/index.ts:457-468` reads an id that queueing already nulled.
- **D-03 CONFIRMED.** `engine/task-assignments.ts:130` 1.5×; `:673-676` effective-hours multipliers; `tools/registry/labor.ts:617-622` persists `progressHours > requiredHours`; `state/invariants-extra.ts:511-517` throws on it. Enforcement: `tick.ts:91-93`, `scheduler/index.ts:573`, `effects.ts:113`, `facade.ts:153,208,263-268`, `scenario.ts:454`. Tool-time has no assert, so a vague `assign_task` succeeds then throws at the next boundary.
- **D-04 CONFIRMED.** Union at `state/foundation-seams.ts:371-378` includes `offered`/`in_progress`; writer search finds zero task-ticket writes for either (only declarations + unrelated prose). Night resolves to `done` (`delegation.ts:238-245`); performance scores only `verified|failed|refused` (`worker-performance.ts:195-201`).
- **D-05 CONFIRMED.** `engine/delegation.ts:169-203` has no terminal-state guard (any defined status → `verified`); `reinstructTask` (`:349-398`) forces `accepted`, clears blockers/refusal text, but keeps `reviewState` and hours.
- **D-06 CONFIRMED.** Three scorers at the cited lines with `and`/`wording-only`/`or` semantics; three quality numbers at the cited lines read by different consumers.
- **D-07 CONFIRMED.** No `available()`/`prerequisite` on delegation/chore tools; opening state lacks labour seams (`engine/scenario.ts:404-452`); rejections at the cited lines.
- **D-08 CONFIRMED.** Single call site `task-assignments.ts:707-712`; returned at `tools/registry/labor.ts:745` but no `workQuality` field in `foundation-seams.ts:360-388`; night scoring uses constants (`worker-performance.ts:212-225`).
- **D-09 CONFIRMED.** Two seams (`runner/delegation.ts` records vs `engine/delegation.ts` state); `get_delegation_status` supervisors vs `orgChart` disagree as cited.

## Profitability (P-01…P-09)

- **P-01/P-02/P-04 CONFIRMED** as documentation/code-status observations (README lines 3, 5, 48; `run.ts` drivers).
- **P-03 CONFIRMED exactly.** `runner/lifecycle-drivers.ts:567-579` routes all three ids to one call with `undefined` prelude; `:111-116` admits the future hook; `:484-501` shares seeds; `:243-255` bands require 10–30%; `:374-391` computes advantage 0 on identical medians. Unstatisfiable as shipped.
- **P-05/P-06/P-07/P-08/P-09 CONFIRMED** as stated (tool-only seams, payable wall, anti-exploit-by-design, one-field script at `runner/scripted.ts:22,115-141,181-625`, aggregate contract argument).

## Dead/duplicate code (C-01…C-11)

- **C-01 CONFIRMED.** Baseline JSON parses to 264 entries; sampled exports (`care.ts:141,255`; `soil.ts:250`; `prompt.ts:306`; `registry.ts:397`; `financial-report.ts:268`) have no `src/` references outside their own file.
- **C-02…C-11 CONFIRMED** as stated, including the stale `ancillary-income.ts:1` marker vs `finance.ts:1412` usage, the foundation one-system comment, and the reporting-only `clock/scoring/observation` slots (`tick.ts:16-32,46,84-87,124`; `systems.ts:98-123`).

## Lat.md references used

`[[tools]]`, `[[simulation]]`, `[[scheduler]]`, `[[finance]]`, `[[providers]]`, `[[tool-domains]]`, `[[error-model]]`, `[[runner-internals]]`, `[[engine-support]]`, `[[invariants]]`, `[[state-seams]]`, `[[machinery-labor]]`, `[[season-workflows]]`, `[[runner-scripts]]`, `[[validity]]`, `[[enterprise-economics]]`, `[[marketing-channels]]`, `[[community-welfare]]`, `[[state-model]]`, `[[spatial-realism]]`, `[[crops]]`.
