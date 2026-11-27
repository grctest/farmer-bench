# Findings and fixes — documentation-state reconciliation (v2)

Severity-ranked. **In-scope** findings propose documentation text only; no file outside this audit folder was changed. **Out-of-scope blockers** are code/test/tooling defects discovered while verifying claims — they are recorded as evidence and proposed fixes, but fixing them is not part of a documentation pass.

## Summary

| ID | Severity | Scope | Finding |
|---|---|---|---|
| F-01 | Critical | In-scope docs | `README.md:3` publishes profit figures that contradict the committed baseline. |
| F-02 | High | In-scope docs | `lat.md/validity-evidence.md:11` and `lat.md/agent-readiness.md:77` repeat the stale figures. |
| F-03 | High | In-scope docs | Four passages describe the gate set as V1–V9 although `ValidityGateId` includes V10. |
| B-01 | High | Out-of-scope blocker | `bun test` has a reproducible failure (`warnSmallBoard` stderr vs test expectation). |
| F-04 | Medium | In-scope docs | README presents the golden-update checker as an enforced PR gate; it is unwired. |
| F-05 | Medium | In-scope docs | `cli-commands.md` credits `report` with rankability/validity filtering it does not do. |
| F-06 | Medium | In-scope docs | `code-quality-improvements.md` states unqualified "all gates green" against current failures. |
| F-07 | Low | In-scope docs | `cli-and-operations.md` command list omits `validity`/`publish`; play loop symbol imprecise. |
| B-02 | Low | Out-of-scope blocker | `scoredRunId` collides across `--years`, silently failing scored-run persistence. |
| V-01 | Info | Validation blocker | `lat check` cannot run; no `lat` CLI installed. |
| V-02 | Info | Validation blocker | 9p `EIO` + full `/tmp` tmpfs prevented an in-place full `bun run check`. |

---

## F-01 — Critical — README headline profit figures are stale

- **File/symbol:** `README.md:3` (headline paragraph); ground truth `docs/reference/scripted-year-baseline.json` `attempts[].profitCents`.
- **Before:** `seeds 1–3: −478,835 / +945,707 / +1,469,650 cents`
- **After (proposed):** `seeds 1–3: −470,673 / +883,993 / +1,511,275 cents, per \`docs/reference/scripted-year-baseline.json\``
- **Evidence:** JSON contains `profitCents` `-470,673`, `883,993`, `1,511,275` (seeds 1/2/3) with `finalHash` `da2eef6f…` for seed 1. `bun run reference:check` → `Reference year verified (3 seeds, 1 fields, 12 scenarios).` A CLI probe of `farmbench run --driver scripted_farm_year --seed 1` returned `navCents: 20663327`, matching the JSON's seed-1 terminal NAV. The prose—not the artifact—is stale.
- **Risk:** A reader quoting the README gets numbers that differ from the checked artifact by +8,162 / −61,714 / +41,625 cents. This is exactly the "trust stale documentation" failure the reconciliation is meant to prevent.
- **Fix:** Apply [P-1](step-3-rewrite-stale-claims.md); keep the qualitative "seed 1 unprofitable, 2–3 profitable" statement, which is still correct.

## F-02 — High — same drift repeated in two knowledge-graph docs

- **Files/symbols:** `lat.md/validity-evidence.md:11` (`Baselines` section) and `lat.md/agent-readiness.md:77` (closure-highlights paragraph).
- **Before (validity-evidence):** `(−478,835 / +945,707 / +1,469,650 cents profit)`
- **Before (agent-readiness):** `(+945,707 / +1,469,650 cents) and unprofitable on seed 1 (−478,835 cents)`
- **After (proposed):** `(−470,673 / +883,993 / +1,511,275 cents profit)` and `(+883,993 / +1,511,275 cents) and unprofitable on seed 1 (−470,673 cents)`, respectively.
- **Evidence:** Same JSON and `reference:check` output as F-01. `lat.md/remediation-state.md:33` already states the correct direction without numbers, so the graph currently mixes correct direction with stale magnitudes.
- **Risk:** Three docs contradict one artifact; an agent reading `lat.md` RAG context will reproduce wrong numbers.
- **Fix:** Apply [P-6](step-3-rewrite-stale-claims.md) and [P-8](step-3-rewrite-stale-claims.md).

## F-03 — High — gate set documented as V1–V9 although V10 is authoritative

- **Files/symbols:** `lat.md/validity.md:3,9,11`; `lat.md/validity-evidence.md:5`; `lat.md/scoring.md:23`. Ground truth `src/farmbench/validity/gates.ts#ValidityGateId`, `#GATE_NAMES`, `#evaluateValidityGates`.
- **Before:** "V1–V9 gates", "Nine gates (V1–V9)", "`ValidityGateId` names V1–V9", "evidence feeds V1–V9", "The V1–V9 publication gates …".
- **After (proposed):** "V1–V10 gates (V10 conditional on ranking evidence)", "Nine always-on gates (V1–V9) … a tenth gate (V10, ranked sample sufficiency) is evaluated when ranking evidence is supplied", "`ValidityGateId` names V1–V10", "feeds V1–V9 and the conditional V10 ranked-sample gate", "V1–V9 publication gates plus the conditional V10 ranked-sample gate …".
- **Evidence:** `gates.ts:17-27` lists `'V10'`; `:174-185` `GATE_NAMES.V10 = 'Ranked sample sufficiency'`; `:187` comment "Evaluates V1-V9 plus V10 when ranking evidence is supplied"; `:240-242` adds the V10 gate when `evidence.v10` is present; `:261-272` `evaluateRankedSample`. `lat.md/remediation-state.md:9` already says `V10 blocks one-run leaderboards`, so the docs are internally inconsistent. `CHANGELOG.md:5` also records V10 as shipped.
- **Risk:** `validity.md:9` explicitly calls `GATE_NAMES` "authoritative" while miscounting it. An operator could assume a one-run board passes publication.
- **Fix:** Apply [P-4](step-3-rewrite-stale-claims.md), [P-5](step-3-rewrite-stale-claims.md), [P-7](step-3-rewrite-stale-claims.md). A matching source comment update is proposed in [step 3](step-3-rewrite-stale-claims.md) but is **out of scope** for a docs-only pass.

## B-01 — High — out-of-scope blocker: reproducible test failure blocks `bun run check`

- **File/symbol:** `src/farmbench/cli/commands/leaderboard.ts#warnSmallBoard` (`:17-42`, called at `:64` and `:72`); `tests/unit/zz-todo-v3-contracts.test.ts:758-799` (`season report leaderboard equals the CLI leaderboard from artifacts`).
- **Behavior:** `warnSmallBoard` writes `rankability: board has an entry with 1 ranked attempts; 5 are required to publish (V10)` to the error sink; the test asserts `expect(errors).toEqual([])`, so it fails.
- **Evidence (reproduced in isolation):**
  ```
  $ bun test tests/unit/zz-todo-v3-contracts.test.ts -t 'season report leaderboard equals the CLI leaderboard'
  - []
  + [ "rankability: board has an entry with 1 ranked attempts; 5 are required to publish (V10)" ]
  (fail) todo v3 contracts > season report leaderboard equals the CLI leaderboard from artifacts [743.69ms]
  0 pass / 37 filtered out / 1 fail
  ```
- **Proposed fix (text only, not applied):** either (a) change the test to assert the expected rankability warning instead of an empty error sink (e.g. `expect(errors).toEqual([expect.stringContaining('rankability:')])`) — preferred, since the warning is deliberate evidence of the V10 gate; or (b) have `runLeaderboard` emit the warning to the output sink with a structured `warnings` field instead of `writeError`, and update the test accordingly. Do **not** delete the warning: it is the CLI surface of V10.
- **Scope note:** code/test change; excluded from the documentation pass. Documented here because README:44 describes `bun run check` as the full chain and `lat.md/code-quality-improvements.md:27` claims gates are green.

## F-04 — Medium — golden-update gate described as PR-enforced but not wired

- **File/symbol:** `README.md:50`; `scripts/check-golden-updates.ts#validateGoldenUpdate` (`:12-45`) and its standalone CLI entry (`:123`).
- **Before:** `The golden update gate checks both requirements on pull requests.`
- **After (proposed):** `` `scripts/check-golden-updates.ts` implements both checks when invoked explicitly (`--base <ref> --head <ref>`); it is not yet wired into `bun run check` or repository CI, so pull-request enforcement remains a planned integration. ``
- **Evidence:** `package.json#scripts.check` lists 18 scripts and does not include `check-golden-updates`; no `.github/` workflow exists; repo-wide grep for `check-golden-updates` finds only the script's own usage string and prior audit docs. The two checks themselves are implemented (`Golden-Update: true` trailer regex at `:16`, changelog comparability bullet at `:33-64`).
- **Risk:** Contributors may believe a PR cannot merge with an untrailered golden change when nothing enforces it.
- **Fix:** Apply [P-2](step-3-rewrite-stale-claims.md). If enforcement is desired, that is a separate config/CI task, not a doc edit.

## F-05 — Medium — `report` credited with rankability/validity filtering it does not perform

- **File/symbol:** `lat.md/cli-commands.md:17` (`Leaderboard and reports`); `src/farmbench/cli/commands/report.ts#runReport:7-50`; `runner/results.ts#rebuildReportFromStoredScore:1449-1486`.
- **Before:** `Both filter through [[scoring#Rankability and validity gates]].`
- **After (proposed):** `The leaderboard filters through [[scoring#Rankability and validity gates]] and warns on small boards; the run report rebuilds from a stored score and does not apply a rankability filter.`
- **Evidence:** `leaderboard.ts:63-64` builds a rankable board via `buildSeasonLeaderboard` and calls `warnSmallBoard`; `report.ts:34-38` calls only `rebuildReportFromStoredScore`, whose body (`:1462-1486`) sets `outcome`, `profitCents`, `terminal`, optional `navAudit`, and links — no `isRankable`/gate call. `runner/results.ts` uses `isRankable` at `:973,1209` for leaderboard/aggregation paths, not in `rebuildReportFromStoredScore`.
- **Fix:** Apply the above replacement; preserves all wiki links.

## F-06 — Medium — unqualified "all gates green" snapshot

- **File/symbol:** `lat.md/code-quality-improvements.md:27` (`Gates and verification` section).
- **Before:** `All 15 individual gates are green; the full suite has one pre-existing exploit-probe fixture failure unrelated to these changes.`
- **After (proposed):** `At the time of that pass, all 15 individual gates were green and the full suite had one pre-existing exploit-probe fixture failure unrelated to those changes; current \`bun run check\` results should be read from a fresh run rather than inferred from this snapshot.`
- **Evidence:** [B-01](findings-and-fixes.md) reproduces a different failing test in the current tree; `bun run check` did not complete its test stage here. The number "15 individual gates" also does not match the 18 chained scripts in `package.json#scripts.check` (plus tests).
- **Fix:** Apply [P-9](step-3-rewrite-stale-claims.md). Do not weaken or delete any gate to make the old sentence true.

## F-07 — Low — command-surface omission and play-loop precision

- **File/symbol:** `lat.md/cli-and-operations.md:9,29`.
- **Line 9 before:** `routes catalog, smoke, run, season, play, models, human-baseline, replay, report, timeline, archive, export/import and verify commands.`
- **Line 9 after (proposed):** append `, validity and publish` before `commands`.
- **Line 29 note:** `runner/play.ts#runPlayCommand` is credited with executing "each briefing/call/phase line"; that function executes one parsed line (`:211-263`) while `runner/play.ts#runPlayCli:266-279` runs the loop and `cli/commands/play.ts#runPlayCommand:23` is the CLI entry. Proposed precision edit: `The CLI entry [[src/farmbench/cli/commands/play.ts#runPlayCommand]] opens the loop via [[src/farmbench/runner/play.ts#runPlayCli]], and [[src/farmbench/runner/play.ts#runPlayCommand]] executes each briefing/call/phase line …`.
- **Evidence:** `cli.ts:213-247` routes `validity`/`publish`; `HELP` at `:46-47` advertises them.
- **Fix:** text only; no link becomes broken (both symbols exist).

## B-02 — Low — out-of-scope blocker: scored-run id collision across `--years`

- **File/symbol:** `src/farmbench/cli/commands/run.ts#scoredRunId:79-85` and `#persistScoredRun:93-165`.
- **Behavior:** `scoredRunId(driver, seed)` omits `years`, so two invocations with the same driver+seed but different `--years` address the same run store row. The second run warns and returns 0.
- **Evidence (seed 1, years 2):**
  ```
  {"timestamp":"...","level":"warn","message":"scored run persistence failed: UNIQUE constraint failed: run_meta.run_id","tool":"scripted_farm_year"}
  { "seed": "1", "completedYears": 2, "ticks": 2920, ... }
  ```
  The earlier years-1 probe had already created the row; both probes exited 0.
- **Proposed fix (text only, not applied):** include the resolved `years` in the id material, e.g. `scoredRunId(driver, seed, years)` building `${driver}-${seed}-y${years}` before hashing, and pass `years` from `runRunCommand:320-337`; add a test that runs the same seed at 1 and 2 years into one data dir and asserts two distinct `run_meta.run_id` rows.
- **Scope note:** persistence code; excluded from the docs-only pass. Relevant to `lat.md/remediation-state.md:15`, which says `persistScoredRun` writes a store/manifest/archive for scored drivers — true for the first invocation only.

## V-01 — Info — validation blocker: `lat check` unavailable

- **Evidence:** `lat_check` tool returns `Check failed` with no diagnostics; `command -v lat` is empty; `.opencode/plugins/lat.ts:5-9` invokes external `lat` via `execFileSync` with a 30 s timeout and wraps failures as `""`/`"Check failed"`.
- **Substitute:** manual hygiene scan (0 violations over 61 docs) and wiki-link scan (0 broken of 2,791) documented in [step 4](step-4-section-hygiene.md) / [step 5](step-5-link-continuity.md). No doc was edited to make the tool pass.

## V-02 — Info — validation blocker: environment prevented an in-place full check

- **Evidence:** workspace is a 9p mount (`C:\ on /workspace type 9p`); single-file `cat` failed 19/30 attempts with `EIO`; initial `bun run check` attempts failed at `file-size` because the local snapshot lacked `.git`, then at `api:check` because copied `zod` was incomplete, and `bun test` first hit `ENOSPC` writing to a full `/tmp` tmpfs and later exceeded the time budget (scripted-driver test >200 s vs 90 s timeout).
- **Resolution:** full dependency copy, local git init, and `TMPDIR=/var/tmp/fb-tmp`; all non-test gates then passed and B-01 was reproduced in isolation. The repository was not changed.

---

## Recommended fix order (for a later implementation pass)

1. F-01 + F-02 — correct all three profit-figure copies together; add a doc check that compares quoted figures to the baseline JSON so they cannot drift again.
2. F-03 — update the four gate-count passages; add a source-comment follow-up for `gates.ts:1`.
3. B-01 — align the leaderboard test with the intentional V10 warning before claiming `bun run check` is green.
4. F-04 + F-05 + F-06 + F-07 — tighten the readiness/command prose.
5. B-02 — decide whether repeated `--years` runs should persist as distinct archives; implement and test separately.

## Audit limitations

- `lat check` could not be executed; only manual structural/link equivalents were available.
- `lat.md/tests/**`, `lat.md/.cache/**`, `plans/**`, `deferred/**`, generated instruction files, and audit-output folders were excluded from the source-of-truth read per the prompt.
- The full `bun test` suite did not finish in this environment; conclusions about the test stage are based on gate output plus the isolated reproduction of B-01.
- No live model provider was used; all probes used fixed seed 1 (plus committed seeds 2/3).
