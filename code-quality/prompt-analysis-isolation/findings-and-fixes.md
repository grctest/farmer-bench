# Findings and fixes — prompt-analysis isolation

Severity-ranked, source-verified findings from a **read-only** audit of the
boundary between FarmBench and its prompt-driven analysis scaffolding. Every
claim below was checked against the actual file and line; every "Fix" is a
**proposed** change for a later authorized implementation pass — no repository
file outside `code-quality/prompt-analysis-isolation/` was edited. Cross-references
point to the six step documents in this folder. The fixed seed (`--seed 1`) was
used for the documented test/CLI intent; no live model provider was invoked.

## Summary table

| ID | Severity | Finding | Step |
|---|---|---|---|
| F-01 | **High** | A production gate's baseline embeds two concrete audit output-file paths; the file-size check counts analysis scaffolding as tracked oversized files. | 3, 5, 6 |
| F-02 | **Medium** | `lat.md/agent-readiness.md:49` links to the nonexistent prompt-folder path `prompts/environmental-prompts/README.md` — a prompt-folder reference **and** a `lat check` failure. | 2, 3, 6 |
| F-03 | **Medium** | `lat.md/scheduler.md:69` defers an architecture gap to an `agent-readiness/.../findings-and-fixes.md` audit output instead of describing implemented state. | 2, 3 |
| F-04 | **Medium** | `lat.md/crop-operations.md:51` ends with a pointer to `agent-readiness/greenhouse-specialty-crop-farmer/findings-and-fixes.md`. | 2, 3 |
| F-05 | **Medium** | Eight test files name `agent-readiness-v2`/`agent-readiness`/audit waves in docstrings, plus a wider `wave-*` family; three `wave I` backlinks already fail `lat check` and a doc glob names the audit-named test family. | 2, 3, 6 |
| F-06 | **Info — keep** | `CHANGELOG.md:22,24,25` records the historical readiness remediation; release history, not runtime coupling. | 1, 2, 6 |
| F-07 | **Info — verified clean** | `src/**`, generated `api-manifest.json`, generated tool docs and root `README.md`/`CONTRIBUTING.md` contain **zero** audit-folder/prompt-folder references; all `prompt`/`scenario`/`audit`/`readiness` hits there are legitimate concepts. | 1, 2, 5 |
| F-08 | **Info — pre-existing** | `bun run check` fails on an unrelated unit assertion and `lat check` has 13 other unrelated errors; none is caused by or fixed by isolation edits. | 6 |

---

## F-01 — High — production file-size gate baselines audit output files

- **Evidence:** `scripts/file-size-baseline.json:2-3` contains the literal keys
  `"agent-extra-readiness/information/subscription-timeliness-farmer/evidence/probe-seed1.json": 1558`
  and `.../probe-seed1.raw.txt": 1560`. `scripts/check-file-length.ts:21-27`
  enumerates `git ls-files -z --cached --others --exclude-standard` with only a
  `lat.md/` prose exclusion (`:38`); both audit files are tracked (verified with
  `git ls-files --cached --others --exclude-standard`). `bun run scripts/check-file-length.ts`
  passes with `Checked 6315 files against the 1500-line limit (11 baselined
  oversized files)`; the two audit files total 3,117 physical lines
  (`wc -l` 1557 + 1560; the gate's trailing-newline count yields the baselined
  1558/1560). The whole `bun run check` chain depends on this gate.
- **Effect:** A shipped verification script's accepted-debt baseline is coupled
  to an analysis output folder. Removing or regenerating the audit output (a
  natural future cleanup) silently turns the gate into a "removed baseline
  entries — run --update" warning, and a naive deletion of lines 2-3 would make
  the gate **fail** with two "new oversized file" violations because those
  tracked files are still scanned. The config also leaks an audit path into a
  production surface, exactly the leak this prompt targets.
- **Fix:** Two coordinated edits (full code in [step-3-remove-coupling.md](step-3-remove-coupling.md) §3.1):
  1. In `scripts/check-file-length.ts#collectOversized`, add an
     `AUDIT_OUTPUT_PREFIXES` constant (`agent-readiness/`, `agent-readiness-v2/`,
     `agent-readiness-v3/`, `agent-sales-readiness/`, `agent-environmental-readiness/`,
     `agent-extra-readiness/`, `testing-readiness/`) and, next to the existing
     `if (filePath.startsWith('lat.md/')) continue;` at line 38, skip any path
     starting with one of those prefixes.
  2. Delete lines 2-3 of `scripts/file-size-baseline.json`, leaving its 9
     legitimate entries untouched.
  Expected: `bun run file-size` reports 9 baselined oversized files, same cap and
  ratchet semantics, no audit path in any production config. (The
  `bun run file-size --update` rewrite belongs to the implementation pass only.)

## F-02 — Medium — broken prompt-folder link in the readiness concept doc

- **Evidence:** `lat.md/agent-readiness.md:49` reads "The set is indexed in
  [[prompts/environmental-prompts/README.md]] …". `lat check` reports
  `lat.md/agent-readiness.md:49: broken link [[prompts/environmental-prompts/README.md]] — repository file or directory "prompts/environmental-prompts/README.md" not found`.
  The actual prompt index is `environmental-prompts/README.md` (no `prompts/`
  parent), so the link is both a prompt-folder reference and dangling. This doc
  is a sanctioned concept home (C-08), so the fix must keep the concept, not
  delete the section.
- **Effect:** The knowledge graph fails validation on a link to analysis
  scaffolding; a consumer following the link gets a missing target and a
  prompt-folder path in documentation.
- **Fix:** Replace the two sentences at `lat.md/agent-readiness.md:49` with:

  > Each prompt targets one implemented or documented environmental seam. The set
  > is deliberately not yet run; the environmental seams themselves are documented
  > in [[environmental-systems]] and [[weather]].

  Minimal alternative (less isolation, but fixes validation): retarget only the
  link to `[[environmental-prompts/README.md]]`. Preferred is the fuller
  replacement, which keeps the "not yet run" status and names implemented concept
  docs instead of a prompt folder.

## F-03 — Medium — architecture doc links an audit output file

- **Evidence:** `lat.md/scheduler.md:69` (section "Crew capacity caveat"):
  "The agent-readiness audit at
  [[agent-readiness/large-crew-multi-foreman-farmer/findings-and-fixes.md]]
  records the verified implemented-state gap and its proposed fix." The shippable
  seams are `src/farmbench/engine/delegation.ts:29-30`
  (`FOREMAN_SPAN_OF_CONTROL`), `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`
  and `#DEFAULT_CAPACITY_RESOURCES` (lines 65-67 of the doc).
- **Effect:** A module/architecture doc delegates its explanation to an audit
  artifact rather than stating what the code does; if the audit folder is
  removed, the architecture narrative loses its only statement of the caveat.
- **Fix:** Replace line 69 with:

  > The foreman staffing caveat is an open design item, not shipped behavior:
  > [[src/farmbench/engine/delegation.ts#FOREMAN_SPAN_OF_CONTROL]] bounds direct
  > reports, but [[src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState]]
  > derives slots only from hands and the serviceable fleet.

  Preserves the "gap exists" meaning and uses narrow source-symbol links per the
  lat.md syntax primer.

## F-04 — Medium — domain doc tracks a gap in an audit output file

- **Evidence:** `lat.md/crop-operations.md:51` ends: "Remaining gap:
  `processHarvestLot` still leaves a zero-quantity graded lot that no sale tool
  accepts. This is tracked in
  `agent-readiness/greenhouse-specialty-crop-farmer/findings-and-fixes.md`."
- **Effect:** A domain doc's implemented-state gap is attributed to an external
  audit folder; the gap itself is a real product statement and should survive
  independently of the analysis artifact.
- **Fix:** Delete only the final tracking sentence, replacing it with a
  self-contained clause; keep the "Remaining gap" sentence verbatim:

  > Remaining gap: `processHarvestLot` still leaves a zero-quantity graded lot that
  > no sale tool accepts; the graded-lot lifecycle is incomplete on the shipped
  > sale path.

## F-05 — Medium — audit-lineage names and backlinks in the test suite

- **Evidence:** Exact content matches (step 1):
  `tests/unit/agent-readiness-crossfile.test.ts:1`,
  `tests/unit/agent-readiness-v2-crossfile.test.ts:1`,
  `tests/unit/agent-readiness-wave-c.test.ts:1,11`,
  `tests/unit/agent-readiness-wave-h.test.ts:1`,
  `tests/unit/engine/agent-readiness-v2-crossfile.test.ts:1`,
  `tests/unit/engine/agent-readiness-wave-g.test.ts:1`,
  `tests/unit/engine/wave-e-agent-readiness.test.ts:1`,
  `tests/unit/engine/wave-i-certifications-programs.test.ts:1`.
  Additional audit-named files without a matching first-line token:
  `tests/unit/agent-readiness-v2-crew-solo.test.ts`,
  `tests/unit/agent-readiness-v2-p2-crossfile.test.ts`,
  `tests/unit/engine/agent-readiness-p2-value-regenerative.test.ts`,
  `tests/unit/engine/insurance-readiness-fixes.test.ts`,
  `tests/unit/engine/p2-environmental-observability.test.ts`,
  `tests/unit/engine/w8-environmental-readiness.test.ts`, plus `wave-a..wave-i`
  across `tests/unit/{engine,tools,runner,scoring}`. `lat check` already reports
  `tests/unit/engine/wave-i-certifications-programs.test.ts:46,257,444` `@lat:`
  backlinks to nonexistent `unit-engine#…#wave I …` sections.
  `lat.md/agent-readiness.md:21` names the family with the glob
  `tests/unit/agent-readiness-*.test.ts`.
- **Effect:** Test names/comments and one doc glob carry audit-process lineage
  (`agent-readiness-v2`, remediation waves) instead of behavior/spec names,
  contrary to §4 ("test names and comments should reference specs and behavior,
  not prompt folders"). Three backlinks are already broken. This is the largest
  count of remaining references, though none affects runtime behavior.
- **Fix:** Reword first-line docstrings (and the one `describe` in
  `agent-readiness-wave-c.test.ts:11`) to the behavior each file actually asserts,
  and rename the audit-named files. Exact current → proposed wording and the
  rename map are in [step-3-remove-coupling.md](step-3-remove-coupling.md) §3.3.
  Constraints: change no assertion, no test body, and no valid `@lat:` target;
  repair the three `wave I` backlinks to existing `lat.md/tests/**` section ids;
  after renames, update `lat.md/agent-readiness.md:21` to name behavior-based
  modules instead of the `agent-readiness-*` glob. Leave domain-predicate
  `readiness` tests (C-06) unchanged.

## F-06 — Info (keep) — historical release notes

- **Evidence:** `CHANGELOG.md:22,24,25` mention the `agent-readiness-v2`
  remediation pass and `tests/unit/agent-readiness-*` regression suites.
- **Effect:** None on runtime or validation; these are immutable release history.
- **Fix:** **No change proposed.** Rewriting history would falsify the record,
  and `CHANGELOG.md` is outside §4's production surfaces.

## F-07 — Info (verified clean) — runtime and generated surfaces need no fix

- **Evidence:** `grep -rnE` over `src/**` for all audit-folder patterns returned
  `(none)`; `src/farmbench/api-manifest.json` and `docs/**` likewise (0 matches).
  The broad hits are legitimate: provider prompts (`src/farmbench/providers/prompt.ts:1-6,85-88,190`,
  `session.ts:493-545`, `types.ts:81-83`), benchmark scenarios
  (`src/farmbench/runner/scenario-library.ts:1,25-60`,
  `src/farmbench/engine/scenario.ts`, `src/farmbench/api-manifest.json:859-860`),
  NAV/security/stewardship audits (`src/farmbench/validity/methodology.ts:165-171`,
  `scripts/check-security.ts:42-75`, `src/farmbench/tools/registry-work-orders.ts:815-841`),
  and domain readiness predicates (`tests/unit/engine/bees.test.ts:715`,
  `advanced-reproduction.test.ts:65`, `livestock-breeding-health.test.ts:677`).
- **Effect:** Confirms the isolation problem is confined to one gate config, three
  doc lines, and test naming; no runtime refactor is justified.
- **Fix:** **No change proposed** (classification C-01–C-08 in
  [step-2-classification.md](step-2-classification.md)).

## F-08 — Info (pre-existing) — validation failures not caused by isolation

- **Evidence:** `bun run check` passes every gate through `reference:check`, then
  fails at `tests/unit/agent-readiness-v2-crossfile.test.ts:56`
  (`Expected "manage_bees", Received "send_to_processing"`; 12 pass / 1 fail on a
  focused rerun) and is killed at 15 minutes. `lat check` reports 14 errors; only
  the `prompts/environmental-prompts/README.md` one (F-02) is on-topic, and three
  `wave I` backlink errors are addressed by F-05. The other 10 (broken
  `machinery-labor.ts` symbols, `tool-domains.ts` symbol, three `weather.ts`
  symbols, `w6-livestock-environment` section, `p0-land-integrity` section, and
  two overlong leading paragraphs) are unrelated. Git "dubious ownership" also
  blocks the first `bun run check` attempt until a transient `safe.directory` env
  var is supplied.
- **Effect:** Neither command is a clean pass today; this audit must not "fix"
  unrelated code or tests to make them green.
- **Fix:** **No change proposed here.** Record the baselines; address separately.

---

## Final grep — audit-folder references remaining in production paths

```
grep -rnE 'agent-readiness|agent-sales-readiness|testing-readiness|agent-extra-readiness|agent-environmental-readiness|testing_prompts|environmental-prompts|sales-prompts|extra-prompts|prompts/' \
  src scripts tests docs README.md CONTRIBUTING.md CHANGELOG.md package.json biome.json tsconfig.json
```

Remaining (analysis-only pass; every line maps to a finding above):

```
scripts/file-size-baseline.json:2-3                                          F-01
tests/unit/agent-readiness-crossfile.test.ts:1                               F-05
tests/unit/agent-readiness-v2-crossfile.test.ts:1                            F-05
tests/unit/agent-readiness-wave-c.test.ts:1,11                               F-05
tests/unit/agent-readiness-wave-h.test.ts:1                                  F-05
tests/unit/engine/agent-readiness-v2-crossfile.test.ts:1                      F-05
tests/unit/engine/agent-readiness-wave-g.test.ts:1                            F-05
tests/unit/engine/wave-e-agent-readiness.test.ts:1                            F-05
tests/unit/engine/wave-i-certifications-programs.test.ts:1                    F-05
CHANGELOG.md:22,24,25                                                        F-06 (keep: history)
```

Separately in non-test `lat.md/`: `agent-readiness.md:49` (F-02),
`scheduler.md:69` (F-03), `crop-operations.md:51` (F-04). Per-area counts:
`src` **0**, `scripts` **1**, `tests` **8**, `docs` **0**.

## Recommended fix order

1. **F-01** — exclude audit output folders from `check-file-length.ts` and drop
   the two baseline entries; verify `bun run file-size` reports 9 entries.
2. **F-02** — replace the broken prompt-folder link; confirm `lat check` error
   count drops from 14 to 13.
3. **F-03, F-04** — reword the two non-readiness docs to describe implemented
   state with source-symbol links.
4. **F-05** — reword/rename test files and repair the three `wave I` backlinks;
   only then update the `lat.md/agent-readiness.md:21` glob. Re-run `lat check`
   (expect the three `wave I` errors to clear) and the focused test suites.
5. **F-06, F-07, F-08** — no isolation edits; keep CHANGELOG history and track
   the pre-existing check/test failures separately.
6. Re-run `bun run check`, `bun test`, `lat check`, and the final grep; accept
   `CHANGELOG.md` history as the only remaining audit-family reference.
