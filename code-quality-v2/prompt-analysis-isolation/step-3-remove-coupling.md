# Step 3 — Remove coupling (proposals only, not applied)

Every edit below is a **text-only proposal**. No file was changed.

## 3.1 `scripts/check-file-length.ts` — HIGH (introduced by the prior remediation)

**Current (`scripts/check-file-length.ts:22-31`):**

```ts
/** Prompt/agent audit output is generated analysis, not shippable source. */
const AUDIT_OUTPUT_PREFIXES = [
  'agent-readiness/',
  'agent-readiness-v2/',
  'agent-readiness-v3/',
  'agent-sales-readiness/',
  'agent-environmental-readiness/',
  'agent-extra-readiness/',
  'testing-readiness/',
] as const;
```

**And in `collectOversized` (`scripts/check-file-length.ts:46-52`):**

```ts
  for (const filePath of fileList) {
    // The knowledge graph is prose, not code: long test specs are legitimate and
    // must not force artificial splits of source modules.
    if (filePath.startsWith('lat.md/')) continue;
    if (AUDIT_OUTPUT_PREFIXES.some((prefix) => filePath.startsWith(prefix))) {
      continue;
    }
```

**Preferred fix (single source of truth in `.gitignore`):**

1. Delete `scripts/check-file-length.ts:22-31` in full.
2. Delete `scripts/check-file-length.ts:50-52` (the `AUDIT_OUTPUT_PREFIXES` check).
3. Keep `scripts/check-file-length.ts:49` (`lat.md/` prose exclusion) unchanged.
4. Extend `.gitignore:18` from `/agent-readiness` to the complete audit-output
   set, so the existing `git ls-files … --exclude-standard` at
   `scripts/check-file-length.ts:32-36` filters them automatically:

```gitignore
# analysis scaffolding — not shipped product
/agent-readiness
/agent-readiness-v2
/agent-readiness-v3
/agent-readiness-v4
/agent-readiness-v5
/agent-readiness-v6
/agent-sales-readiness
/agent-sales-readiness-v2
/agent-environmental-readiness
/agent-extra-readiness
/testing-readiness
```

**Why behavior is preserved:** `scripts/check-file-length.ts:34` already passes
`--exclude-standard`, so ignored folders are already absent from `fileList`;
moving the exclusion into `.gitignore` removes the same files without changing
the scanned product set, the 1500-line cap, or the ratchet at `:74-101`.
`scripts/file-size-baseline.json` (now 23 clean entries) stays valid.

**Alternative fix (positive product allowlist):** replace `AUDIT_OUTPUT_PREFIXES`
with a `PRODUCT_ROOTS` allowlist (`'src/'`, `'scripts/'`, `'tests/'`, `'docs/'`,
`'README.md'`, `'CONTRIBUTING.md'`, `'CHANGELOG.md'`, `'package.json'`,
`'biome.json'`, `'tsconfig.json'`, …) and skip any path not under a product root.
Caveat: this *changes* the gate's scope — root-level files outside the list
(e.g. `.gitignore`, other dotfiles) would no longer be counted — so it needs a
deliberate rebaseline and is less behavior-preserving than the preferred fix.

**Tradeoff to record:** the preferred fix moves audit names from `scripts/` into
`.gitignore`. `.gitignore` is outside the prompt's enumerated search set and is
the correct semantic home for "not shipped"; treat it as an accepted exclusion
registry, not product coupling. Do **not** ignore the prompt folders themselves
(`prompts/`, `sales-prompts/`, `environmental-prompts/`, `extra-prompts/`,
`testing_prompts/`, `code-quality-prompts/`) — the prompt forbids altering them.

## 3.2 `lat.md/environmental-systems.md:35` — MEDIUM (missed by prior audit)

**Current (end of line 35):**

> … Agents perceive all of it through [[src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts]] and [[src/farmbench/engine/observe.ts#buildObservation]], with careful-vs-neglect counterfactuals in [[src/farmbench/runner/lifecycle-drivers-environmental.ts#evaluateEnvironmentalLenses]]. **Readiness audits and their priority order remain in [[agent-environmental-readiness/IMPLEMENTATION-PLAN.md]].**

**Proposed:** delete only the final sentence (bolded above). The paragraph's
implemented seams and the environmental counterfactual harness are already named
with narrow source-symbol links; the appended audit pointer adds no product
information and is the only audit-output reference in this domain doc.

## 3.3 `lat.md/agent-readiness.md` and `lat.md/testing-readiness.md` — MEDIUM

These are sanctioned concept homes: keep the *ideas* (readiness sweeps,
counterfactual lens coverage, guard coverage), remove the literal artifact paths.
Exact current → proposed replacements:

| Location | Current | Proposed |
|---|---|---|
| `agent-readiness.md:3` | "Persona-scoped readiness audits live under [[agent-readiness]] and measure …" | "Persona-scoped readiness analysis compares the design docs with shipped handlers, tool registration and a fixed-seed run to measure …" |
| `agent-readiness.md:7` | `[[agent-readiness/certified-organic-ecosystem-farmer]]`, `[[agent-readiness/adaptive-strategy-switching-farmer]]`, `[[agent-readiness/small-ruminant-sheep-lamb-farmer]]` | "Certification/credit, mid-season pivot and small-ruminant personas cover compliance, enterprise expansion and species-specific branches." |
| `agent-readiness.md:11` | "were re-run into [[agent-readiness-v2]] …" | "were re-analysed against current source …" |
| `agent-readiness.md:13` | "The 26 re-audits are recorded in [[agent-readiness-v2/README.md]]." | delete the sentence |
| `agent-readiness.md:21` | "regression suites under `tests/unit/agent-readiness-*.test.ts` … the v2 audits remain the historical record in [[agent-readiness-v2]]." | "regression suites in `tests/unit/**` … the earlier re-analysis remains the historical record." |
| `agent-readiness.md:35`, `:43` | "These are documented in [[agent-readiness-v2/README.md]] / [[agent-readiness-v3/README.md]] rather than …" | "These remain open rather than being papered over with arbitrary constants." |
| `agent-readiness.md:39` | "The 91 scenario prompts in `prompts/` were run into [[agent-readiness-v3]] …" | "Ninety-one strategy lenses were re-analysed from current source …" |
| `agent-readiness.md:53` | "The 55 prompts in `prompts/environmental-prompts/` audit natural phenomena …" | "Fifty-five environmental lenses cover rain, sun, heat, frost, hail, wind, drought, soil and their effects on livestock, bees, energy and equipment …" (note: `prompts/environmental-prompts/` does not exist; the real folder is top-level `environmental-prompts/`) |
| `agent-readiness.md:55` | "The 55 prompts are audited in `agent-environmental-readiness/` (55 scenario folders); the old `agent-readiness/environmental-*` path is not used." | "Each environmental seam is scored by a paired lens in the 113-lens counterfactual harness; see [[lat.md/validity-evidence.md#Counterfactual lens harness]]." |
| `agent-readiness.md:59`, `:61` | "The 58 prompts in `sales-prompts/` … indexed in [[sales-prompts/README.md]] … audited into [[agent-sales-readiness]] … results target `agent-sales-readiness/<scenario>/` …" | "Fifty-eight sales/valuation lenses … each targets one priced sale/valuation seam and is scored by the counterfactual harness." |
| `agent-readiness.md:65`, `:67` | "Seven focused families live in `extra-prompts/` … indexed in [[extra-prompts/README.md]] … audited into [[agent-extra-readiness]] … `agent-extra-readiness/<category>/<scenario>/` …" | "Seven focused families cover the benchmark's own measurement machinery and cross-system contracts, distinct from production, sales and failure-path lenses." |
| `agent-readiness.md:79`, `:81` | "were re-run into [[agent-readiness-v4]] … Results target `agent-readiness-v4/<scenario>/` folders, and the index in [[agent-readiness-v4/README.md]] …" | "were re-analysed against current source … The per-scenario bottom lines are summarised above." |
| `agent-readiness.md:93`, `:101`, `:107` | "See the audit's `findings-and-fixes.md` for the … ranked list." | delete these trailing sentences (the implemented-state statements stand alone). |
| `agent-readiness.md:115` | "The full ranked list … lives in `agent-readiness/crops-only-farmer/findings-and-fixes.md`." | "The remaining blocker above is the open item for this persona." |
| `testing-readiness.md:5` | "The fifteen … audits in [[testing-readiness/README.md]] follow the prompts in [[testing_prompts/README.md]] … See [[agent-readiness]] … and [[agent-readiness-v2]] …" | "Fifteen provider-free, fixed-seed failure-path audits cover guards and horizons. See [[agent-readiness]] for the readiness concept." |
| `testing-readiness.md:17` | "Every finding is cross-checked against [[agent-readiness-v2/README.md]], which also records which older defects are now fixed in the current tree." | "Defects already fixed in the current tree are reported as resolved." |

Do not touch `lat.md/validity-evidence.md:19` or `lat.md/lat.md:62-63` — those
are concept links, classified C-05 (keep).

## 3.4 Test naming — MEDIUM (partial fix; complete it)

Reword docstrings/`describe` strings; change **no assertion, no test body, and no
valid `@lat:` comment**. Concrete first-line rewords:

| File:line | Current | Proposed |
|---|---|---|
| `tests/unit/agent-readiness-wave-c.test.ts:1` | "Regressions for the wave-C agent-readiness fixes (water, scripted sale, regrade, postharvest, root units)." | "Regressions for water dates, the scripted grain sale, regrading, postharvest lines and root-storage units." |
| `tests/unit/agent-readiness-wave-c.test.ts:11` | `describe('wave-C agent-readiness fixes', …)` | `describe('water, sale, regrade, postharvest and root-unit regressions', …)` |
| `tests/unit/agent-readiness-v2-crossfile.test.ts:1` | "Focused cross-file regressions for the agent-readiness-v2 remaining fixes." | "Focused cross-file regressions for the remaining engine and tool seams." |
| `tests/unit/agent-readiness-crossfile.test.ts:1` | "Cross-file agent-readiness-v2 regression tests for wave 3 fixes." | "Cross-file regression tests for settlement and observation seams." |
| `tests/unit/agent-readiness-wave-h.test.ts:1` | "Focused regressions for the agent-readiness-v2 wave-H fixes." | "Focused cross-file settlement regressions." (narrow using the test bodies at implementation time) |
| `tests/unit/engine/agent-readiness-wave-g.test.ts:1` | "Wave G livestock/apiary agent-readiness regression tests." | "Livestock and apiary regression tests." |
| `tests/unit/engine/agent-readiness-v2-crossfile.test.ts:1` | "Cross-file agent-readiness-v2 regression coverage for engine seams." | "Cross-file regression coverage for engine seams." |
| `tests/unit/engine/wave-i-certifications-programs.test.ts:1` | "Wave I agent-readiness fixes: certifications, programs, ecosystem, upkeep and ancillary income." | "Regressions for certifications, programs, ecosystem credits, upkeep and ancillary income." |
| `tests/unit/engine/wave-i-certifications-programs.test.ts:47,258,445` | `describe('wave I …', …)` | drop the `wave I ` prefix from each `describe` string only. |
| `tests/unit/engine/wave-e-agent-readiness.test.ts:1` | "Wave-E agent-readiness regression tests: amendment N rate and forage economics." | "Regressions for amendment-N rate and forage economics." |

Keep the `@lat:` comments at `wave-i-certifications-programs.test.ts:46,257,444`
**unchanged** — they now resolve to real spec sections at
`lat.md/tests/unit-engine.md:3073,3079,3085` (the prior audit's broken-backlink
finding is fixed). Renaming the spec section headings would be a separate,
coordinated change and is not proposed here.

Rename the 14 audit-named test files to behavior-based names (e.g.
`agent-readiness-wave-c.test.ts` → `water-and-postharvest-regressions.test.ts`),
but note the **blocker**: other audit reports and prose cite the old filenames, so
renames require a coordinated reference sweep before implementation. Update
`lat.md/agent-readiness.md:21` (proposal in §3.3) only *after* renames land.

Lower-priority (optional): generic `readiness` docstrings such as
`tests/unit/engine/insurance-readiness-fixes.test.ts:1` ("Risk-and-insurance
readiness fixes…"), `tests/unit/engine/p2-environmental-observability.test.ts:1`
("P2 environmental-readiness observation…"), and `wave-N` filenames elsewhere
(`w1-*`, `w2-*`, `w3-*`, `w4-*`, `wave-a..i`) are audit-wave lineage but not
literal folder names (classification C-11, softer). Leave domain-predicate
`readiness` tests (C-04) unchanged.
