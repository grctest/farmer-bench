# Findings and fixes — documentation-state reconciliation

Severity-ranked findings from a source-verified, read-only audit of FarmBench's human-facing documentation. Every claim was traced to a source symbol, test, committed artifact, or fixed-seed probe; no claim was accepted on the strength of another prose document. **This is analysis only:** no repository file was edited. Each "Fix" below is exact proposed text/symbol-level work for a later, separately authorized implementation pass. No gate is loosened and no test is deleted.

## Summary table

| ID | Severity | Finding | Step |
|---|---|---|---|
| F-01 | **Critical** | `README.md` headline says the reference is "not reliably profitable" and "not a profitability claim"; all three seeds are profitable and a floor is enforced. | 1, 2, 3, 6 |
| F-02 | **Critical** | `lat.md/validity-evidence.md:11` contains three mutually contradictory profitability statements, all wrong, in one paragraph. | 1, 2, 3 |
| F-03 | **High** | `lat.md/agent-readiness.md` repeats "no profitability floor / ~$50k in the red" in five "current implemented state" snapshots. | 1, 2, 3 |
| F-04 | **High** | Three audit families described as "not yet run" have 55/59/7 completed audit folders; one path is wrong and its wiki link is dangling. | 3, 5 |
| F-05 | Medium | `lat.md/validity.md:9` attributes ten topics to nine V-gates and uses names that differ from `GATE_NAMES`. | 1, 2, 3 |
| F-06 | Medium | `lat.md/cli-and-operations.md` undercounts the command surface and points human play at the per-line executor rather than the CLI entry. | 2, 3, 5 |
| F-07 | Medium | `lat.md/cli-commands.md:5` claims every command opens one run store; catalog/smoke/models do not. | 1, 2, 3 |
| F-08 | Medium | `README.md:48` names 5 of the 18 `check` stages; `bun run check` currently fails at stage 1. | 2, 3, 6 |
| F-09 | Low | `lat.md/agent-readiness.md:15` says the grain-sale fix is "absent from scripted.ts", contradicting `:23` and live source. | 1, 2, 3 |
| F-10 | Low | `lat.md/lat.md:5` uses `[[section]]` as an illustrative placeholder that parses as a dangling link. | 3, 5 |
| F-11 | Low | `lat.md/agent-readiness.md:63-65` leading paragraph is 489 chars (>250). | 4 |
| F-12 | Low | `README.md:18` says "Bun 1.3.14 or newer" while `package.json:7` pins exactly `1.3.14`. | 1, 2 |
| F-13 | Info (validation) | `lat check` and `bun run check` both fail; full `bun test` inconclusive. Out of scope for a prose-only edit. | 4, 5, 6 |
| F-14 | Info (verified working, no fix) | Command routing, no-op/scripted split, gates, methodology, phase clock and link integrity are as documented. | all |

---

## F-01 — Critical — README profitability headline is stale

- **Evidence:** `README.md:3` says "the published 365-day reference result shows the shipped scripted driver is not reliably profitable across fixed seeds. FarmBench is therefore not yet a complete, proven-playable scored benchmark." `README.md:5` calls the artifact "evidence, not a profitability claim." Against this: `docs/reference/scripted-year-baseline.json:17-44` records `profitCents` `706453`/`1650877`/`2032827` and `profitable:true` for seeds 1/2/3; `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:12-13` (= 1) is enforced at `:40-49`; `bun run reference:check` exits 0; the seed-1 CLI probe returned `navCents 21840453` and `finalHash ce216cfd…` matching the artifact at `:19,23`.
- **Effect:** the first thing a future agent or operator reads is an inverse readiness statement. It invites the conclusion that no reference seed clears a floor, which is false and discourages use of a driver that is in fact reproducible and gate-checked.
- **Fix (proposed, not applied):** in `README.md:3`, replace the two sentences with: "The published 365-day reference result (`docs/reference/scripted-year-baseline.json`) shows the shipped scripted driver clearing an enforced positive-NAV floor on all three fixed seeds (seeds 1–3: +706,453 / +1,650,877 / +2,032,827 cents). `bun run reference:check` re-verifies the committed NAVs, lot counts and hashes on every `check`. FarmBench is still a partial benchmark: the scripted driver is a deterministic regression driver, not a general agent evaluation or a complete playability proof." In `README.md:5`, replace "it is evidence, not a profitability claim" with "it is reproducibility evidence with an enforced positive-NAV floor, not an AI-evaluation result". Keep the C-06 caveats (partial lifecycle, not `survivalist`, not a completed benchmark) unchanged — those remain true. Symbol to cite in the prose: `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS`.

## F-02 — Critical — validity-evidence profitability paragraph self-contradicts

- **Evidence:** `lat.md/validity-evidence.md:11` (one paragraph) says (a) "the shipped script is profitable on one of the three seeds", (b) "`scripts/check-reference-year.ts` … does not yet enforce a profitability floor because the shipped economics do not clear one on all fixed seeds", and (c) "the regenerated reference is therefore unprofitable on all three seeds", then (d) "fixed household/rent costs still need external calibration before a profitability floor can be enforced". The artifact (`:17-44`) says profitable on all three; `check-reference-year.ts:12-13,40-49` enforces the floor and `reference:check` passes; (a) and (c) contradict each other as well as the artifact.
- **Effect:** this is the doc that is supposed to pin claims to artifacts; instead it carries two opposite claims and a false statement about a live gate. A reviewer cannot tell which sentence is authoritative.
- **Fix (proposed, not applied):** in `lat.md/validity-evidence.md:11`, replace (a) with "`docs/reference/scripted-year-baseline.json` records the deterministic 365-day scripted result for three fixed seeds; it is reproducibility evidence, and all three seeds clear the published floor (+706,453 / +1,650,877 / +2,032,827 cents profit)."; replace (b) with "`scripts/check-reference-year.ts` verifies the committed opening/terminal NAVs, profit cents, harvested-lot counts and hashes against a fresh dispatcher run; [[scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS]] (1 cent) makes every attempt fail closed if it is not profitable or falls below the floor."; delete (c) or replace with "the regenerated reference is profitable on all three seeds"; replace (d) with "realized yields and fixed household/rent costs still need external calibration before a *higher, calibrated* profitability floor can be justified." Preserve all surrounding `[[src/farmbench/validity/...]]` links verbatim so link continuity (step 5) holds.

## F-03 — High — agent-readiness snapshots still describe a losing, floorless reference

- **Evidence:** `lat.md/agent-readiness.md:15` "every reference seed ~$50k in the red with no profitability floor"; `:27` "the reference still loses ~$50k on every seed with no profitability floor"; `:35` "Profitability floors and fixed-cost/yield calibration" remain open; `:43` "no published fixed-seed year clears a profitability floor"; `:67` "Profitability floors, fixed-cost/yield calibration and fish price data remain external-data work". All four headings (`:9,19,29,37,63`) label themselves "(current implemented state)", so the reader is told these are current. Artifact and `check-reference-year.ts` contradict each of them.
- **Effect:** five separate "current" statements teach the reader that profitability work is unstarted. Combined with F-01/F-02, the entire human-facing layer reports a benchmark state that no longer exists.
- **Fix (proposed, not applied):** replace `:15` clause with "fixed-cost/yield calibration is still externally sourced, but the seeded reference now clears the enforced `PUBLISHED_PROFITABILITY_FLOOR_CENTS` on all three seeds"; `:27` with "Still requiring external economic data: fixed-cost/yield calibration, the six oversized-file gate, perennial years-to-bearing versus the 365-day horizon, and a few advisory-only seams — the baseline profitability floor is now enforced"; `:35` with "Only items requiring external economic data or product decisions remain open: higher fixed-cost/yield calibration, perennial years-to-bearing versus the 365-day horizon, and fish price/catalog data"; `:43` with "Profitability floors are enforced; the remaining shared external-data gap is calibrated fixed-cost/yield, perennial bearing age and fish pricing"; `:67` with "Fixed-cost/yield calibration and fish price data remain external-data work; the reference profitability floor is enforced and all three seeds clear it." If the intent was to preserve historical v1/v2/v3 wording, retitle those sections as "Historical v2/v3 snapshot" instead — but do not keep both "(current implemented state)" and stale facts.

## F-04 — High — completed audit families still documented as "not yet run" (plus dangling link)

- **Evidence:** `lat.md/agent-readiness.md:49` says the 55 environmental prompts are "indexed in `[[prompts/environmental-prompts/README.md]]` and … not yet run, so no `agent-readiness/environmental-*` audit folders exist." Reality: the file is `environmental-prompts/README.md` (repo root; `prompts/` holds only numbered prompt files) and `agent-environmental-readiness/` has 55 audit folders. `:55` says 58 sales prompts are "not yet run"; `agent-sales-readiness/` has 59 folders. `:61` says 102 extra prompts are "not yet run"; `agent-extra-readiness/` has 7 family folders. `:59` count of 102 is correct (110 `.md` files incl. READMEs).
- **Effect:** a dangling wiki link (one cause of `lat check` failure, step 5) and three false "unstarted" statuses that hide 121 completed audit deliverables from anyone following `lat.md/`.
- **Fix (proposed, not applied):** at `:49`, change the path to `[[environmental-prompts/README.md]]` and the status to "is audited in `agent-environmental-readiness/` (55 scenario folders); the `agent-readiness/environmental-*` path is not used." At `:55`, replace ", and is not yet run; results target `agent-sales-readiness/<scenario>/` folders" with "with results in `agent-sales-readiness/<scenario>/` (59 folders)". At `:61`, replace "is not yet run; results target `agent-extra-readiness/<category>/<scenario>/`" with "with results in `agent-extra-readiness/` (7 families)". If these audit folders are intentionally excluded from the knowledge graph, say so explicitly rather than claiming they were never produced. Note the scope guardrail: this is a `lat.md/` prose edit only; do not modify `agent-*` folders or `prompts/`.

## F-05 — Medium — ten gate topics attributed to nine gates

- **Evidence:** `lat.md/validity.md:9` says "Nine gates cover horizon, fairness, outcomes, archives, golden coverage, reference policy, exploits, dominance, calibration, and security" — ten nouns. `src/farmbench/validity/gates.ts:15-24` defines exactly V1–V9; `:169-179` `GATE_NAMES` are "Deterministic fairness", "Run completion handling", "Archive integrity and reporting", "Rule and scoring correctness", "Farm feasibility", "Exploit resistance", "Dominance", "Simulation calibration", "Tool-boundary security". The 1460-tick horizon is checked inside V5 (`evaluateReference`, `:386-399`), not by a tenth gate.
- **Effect:** a reader expects a separate horizon gate that does not exist, and cannot map prose names ("outcomes", "golden coverage") to `ValidityGateResult.name`.
- **Fix (proposed, not applied):** replace `lat.md/validity.md:9` with "Nine gates (V1–V9) cover deterministic fairness, run-completion handling, archive integrity and reporting, rule/scoring correctness, farm feasibility, exploit resistance, dominance, simulation calibration and tool-boundary security; the one-crop-year horizon is enforced inside V5 (`evaluateReference`) rather than by a tenth gate. `[[src/farmbench/validity/gates.ts#GATE_NAMES]]` is the authoritative name list." Add the new `GATE_NAMES` source-symbol link (it exists at `gates.ts:169`); no other link in the section is removed.

## F-06 — Medium — CLI command surface undercounted; human-play link imprecise

- **Evidence:** `lat.md/cli-and-operations.md:9` says "One dispatcher routes catalog, run, season, play, replay, report, archive, and verification commands." `src/farmbench/cli.ts:67-216` is a single `runCli` function with a chain of `if` branches; it also routes `smoke` (`:209-215`), `models` (`:188-190`), `human-baseline` (`:196-203`), and `timeline` (`:153-159`), none named. `--help` lists 18 commands. `:29` links `[[src/farmbench/runner/play.ts#runPlayCommand]]` for human play, but the CLI entry routed at `cli.ts:6,186` is `src/farmbench/cli/commands/play.ts#runPlayCommand:23`; the linked function (`:211-263`) is the per-line executor.
- **Effect:** "one dispatcher" suggests an abstraction that does not exist, and the omitted commands make the advertised surface look smaller than it is; the play link sends a reader to the inner loop rather than the command handler.
- **Fix (proposed, not applied):** at `:9`, replace with "A single `[[src/farmbench/cli.ts#runCli]]` function routes catalog, smoke, run, season, play, models, human-baseline, replay, report, timeline, archive, export/import and verify commands." At `:29`, write "The CLI entry `[[src/farmbench/cli/commands/play.ts#runPlayCommand]]` opens the loop, and `[[src/farmbench/runner/play.ts#runPlayCommand]]` executes each briefing/call/phase line through the same registered tools a model uses." Both source symbols exist; both links resolve.

## F-07 — Medium — "each command opens one run store" overgeneralization

- **Evidence:** `lat.md/cli-commands.md:5` says "Each command validates inputs, opens one run store, and prints results." `src/farmbench/cli/with-single-run.ts#withSingleRun` is used by run-scoped commands; `catalog check` (`cli.ts:81-83`, probe prints counts + hash only), `smoke` (`cli.ts:209-215`, probe prints clock only), and `models` (`cli.ts:188-190`, read-only listing) open no run store.
- **Effect:** a reader assumes catalog/smoke/models persist runs, which affects how they interpret output and cleanup.
- **Fix (proposed, not applied):** replace `:5` with "Run-scoped commands validate inputs and open exactly one run store through `[[src/farmbench/cli/with-single-run.ts#withSingleRun]]`; catalog, smoke and models are store-free operators that validate inputs and print results. See `[[cli-and-operations#CLI and operations#Command surface]]` for routing." Keep the trailing `api-barrels` link unchanged.

## F-08 — Medium — README check-chain description incomplete and silent on failure

- **Evidence:** `README.md:48` says "`bun run check` runs lint, type-checking, architecture checks, catalog validation, and tests." `package.json:15` defines an 18-stage `&&` chain: lint, file-size, function-size, types, arch, orphans, unused-exports, floating-promises, cycles, catalog, realities:check, checklist:check, security, methodology:check, api:check, release-check, reference:check, test. `bun run check` currently exits 1 at stage 1 (`biome check`): 15 `noShadow` diagnostics and 5 formatter diffs (F-13).
- **Effect:** the docs understate what `check` enforces and give no hint that the command is currently red, so a contributor may assume a green local `check`.
- **Fix (proposed, not applied):** replace the sentence with "`bun run check` runs the full gate chain defined in `package.json#scripts.check`: lint, file/function-size, types, architecture, orphan/unused-export/floating-promise/cycle checks, catalog validation, realities and checklist audits, security, methodology, API and release checks, the reference-year check, and tests. These commands do not invoke model providers." Do **not** claim the chain passes; add a separate tracked work item for the lint failure (F-13), owned outside documentation. Keep the `catalog check` sentence that follows unchanged.

## F-09 — Low — grain-sale remediation described as both absent and closed

- **Evidence:** `lat.md/agent-readiness.md:15` says "The grain-sale fix claimed in `agent-readiness/implementation-status.md` is absent from `[[src/farmbench/runner/scripted.ts]]`." The same doc at `:23` lists "the scripted grain sale (dry + `scheduleHaul` before `sell_spot`)" as closed; `src/farmbench/runner/scripted.ts:686` calls `dry_batch` and `:705-709` calls `sell_spot` with `scheduleHaul:true`; `lat.md/runner-scripts.md:11` documents the same behavior.
- **Effect:** the "current implemented state" section gives opposite answers about a fix that is plainly live.
- **Fix (proposed, not applied):** delete the clause from `:15`, or replace it with "the scripted grain-sale fix is present at `[[src/farmbench/runner/scripted.ts#runScriptedFarmYears]]` (dry + `scheduleHaul` before `sell_spot`)". Do not change `agent-readiness/implementation-status.md` (audit-output folder, out of scope).

## F-10 — Low — illustrative `[[section]]` is a dangling link

- **Evidence:** `lat.md/lat.md:5` contains `` `// @lat: [[section]]` `` as a syntax illustration. No file or heading named `section` exists; the manual link audit (step 5) flags it, and it is one of the likely causes of `lat check` failure.
- **Effect:** a validator cannot distinguish example from reference; the graph has a permanently unresolved link in its index document.
- **Fix (proposed, not applied):** replace `:5` with "Source modules carry `// @lat:` comments that link a concrete section — for example `// @lat: [[navigation]]` — describing their behavior. Start with [[navigation]] when changing a subsystem." The replacement resolves to the real `navigation.md#Navigation guide` section, satisfying the syntax-primer intent without a dangling link.

## F-11 — Low — overlong leading paragraph

- **Evidence:** `lat.md/agent-readiness.md:63-65`: the `## V3 findings remediation (current implemented state)` lead at `:65` measures 489 characters after stripping wiki links (AGENTS.md limit: 250). It is the only such violation across 59 non-test docs (step 4).
- **Effect:** violates the documented section-structure rule; `lat` search/RAG context can no longer guarantee a concise section essence.
- **Fix (proposed, not applied):** replace the `:65` paragraph with: "Locally implementable V3 audit findings were fixed in the engine and tools: the adult-livestock birth-year crash, fraction-kg lots, plan-amendment invariants, caller-controlled auction fees, `bin_entry` validation, duplicate notice ids, winterisation without a machine, and spray residue settlement." (≈245 chars, ≤250). Move the second sentence of the current paragraph (per-zone VRI, ET/Ky water yield, frost buffers, etc.) into the body below, split across short paragraphs; keep the `lat.md/agent-readiness.md:67` profitability sentence rewritten per F-03. Do not remove any wiki link.

## F-12 — Low — Bun version claim stricter than the pin

- **Evidence:** `README.md:18` says "Bun 1.3.14 or newer"; `package.json:7` sets `"engines": {"bun": "1.3.14"}` and `:6` `"packageManager": "bun@1.3.14"` — exact, not a range. Probes used 1.3.14 (pinned) and 1.4.4 (`/workspace/.tools/bun`) successfully for the targeted test, so "or newer" is observationally true but not what the manifest enforces.
- **Effect:** minor drift between prose and manifest; an operator on 1.3.15 may be told a different support policy than `package.json` expresses.
- **Fix (proposed, not applied):** choose one source of truth. Recommended: change `README.md:18` to "Bun 1.3.14 (the pinned version in `package.json`)" and leave `package.json` untouched — a config change is out of scope for this documentation audit. Alternatively, if "or newer" is intended policy, propose a separate change to `engines.bun` as `>=1.3.14` with its own owner; do not do both silently.

## F-13 — Info (validation) — validation blockers, out of documentation scope

- **Evidence:** `lat check` (MCP) → `Check failed` with no diagnostics; `lat` CLI absent (`command not found`). `bun run check` → exit 1 at `biome check src tests scripts` (stage 1 of 18): 15 `noShadow` diagnostics and 5 `Formatter would have printed` diffs (CRLF→LF) in `src/farmbench/core/{calendar,canonical,errors,money}.ts` and others; `noShadow` is documented as a warning at `lat.md/scripts-and-tooling.md:17`, yet `biome check` still exits 1. Full `bun test` timed out after 10 min with 32 captured `(fail)` lines (`TypeError: Attempted to assign to readonly property` at `src/farmbench/runner/scripted.ts:120`), while `tests/unit/runner/p0-driver-evidence.test.ts` passes 28/28 in isolation under both 1.3.14 and 1.4.4.
- **Effect:** the advertised `check` workflow cannot currently be exercised end-to-end. This does not contradict any doc claim — neither README nor `lat.md/` asserts that checks are green — but it blocks a clean validation run.
- **Fix (proposed, not applied):** no documentation edit. Route to the owning code-quality workstream: normalize line endings / satisfy Biome formatting and decide `noShadow` policy in `biome.json`; investigate parallel-test isolation around `scripted.ts#sanitizeCanonicalInput:117-124`; install/expose the `lat` CLI or have the MCP tool emit diagnostics. After L-01/L-02 and F-11 are applied, re-run `lat check` to confirm the graph is clean. This audit did not alter any file to make a check pass.

## F-14 — Info (verified working, no fix required)

- CLI routing: `src/farmbench/cli.ts#runCli:67-216`; default `noop_loop` (`run.ts:91-96`), scripted driver (`run.ts:189-211`), `ai` delegation (`run.ts:117-145`). All advertised commands exit 0 at seed 1; seed-1 scripted hash matches the artifact exactly (step 6).
- Gates: `src/farmbench/validity/gates.ts#evaluateValidityGates:182-235` evaluates V1–V9; `#ValidityVerifiers:89-97` and `:275-278,350-357` fail closed on missing/mismatched verifiers; `validityReleaseReport:238-246` requires all gates.
- Publication floor: `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:12-13` enforced at `:40-49`; `bun run reference:check` passes for 3 seeds / 12 scenarios.
- Methodology: `src/farmbench/validity/methodology.ts#METHODOLOGY_CHECKS:108-147`, `#runMethodologyChecks:189-206`; 6/6 PASS.
- Engine defaults: `src/farmbench/engine/facade.ts#createRun:90-163` builds catalog starting state and asserts invariants; `#endPhase:232-289` and `src/farmbench/engine/tick.ts#runTick:72-98` run the canonical system order with fail-closed set equality (`tick.ts:105-...`).
- Structure: 58/59 non-test docs satisfy the leading-paragraph rule; 2,678 of 2,680 wiki links resolve; no subsystem rename requires a `lat.md/navigation.md` update. [[lat.md/simulation#Phase clock]] [[lat.md/architecture#Rulesets and comparability]] [[lat.md/validity#Publication gates]]

---

## Recommended fix order

1. **F-01, F-02, F-03** — correct the profitability narrative in `README.md`, `lat.md/validity-evidence.md` and `lat.md/agent-readiness.md` in one pass; the artifact and checker are the single source of truth. This removes the largest credibility gap.
2. **F-04** — fix the dangling environmental-prompts link and the three "not yet run" statuses; this should also clear one `lat check` failure.
3. **F-10, F-11** — resolve the `[[section]]` placeholder and shorten the 489-char lead, then re-run `lat check`.
4. **F-05, F-06, F-07, F-08** — tighten gate, CLI and check-chain accuracy.
5. **F-09, F-12** — small internal-consistency cleanups.
6. **F-13** — separate code-quality owner; do not couple to the doc pass. Re-run `lat check`, `bun run check`, `reference:check` and the seed-1 CLI probes after implementation.

## Audit limitations

- `lat check` detail was unavailable (no CLI; MCP tool returned only `Check failed`), so structural validation was reproduced manually; the manual findings are consistent with the tool's failure but are not a substitute for its diagnostics.
- Full `bun test` did not complete within the time budget; the isolated re-run of its largest failing file passed, but the full-suite result remains inconclusive and is reported as such.
- Only the docs named in the spec were read in full; remaining non-test `lat.md/` docs were scanned programmatically for structure and claim keywords. `plans/`, `deferred/`, and `lat.md/tests/**` were not used as evidence, per scope.
- No live model provider was invoked at any point.
- Unrelated repository file mtimes changed during this audit while other sub-agents ran in parallel; the focus-doc passages quoted here were re-read afterwards and were byte-unchanged. All tools used by this audit were read-only (the MCP `lat_*` tools, `grep`, `sed`, `stat`, `find`, and the advertised `bun`/CLI commands).
