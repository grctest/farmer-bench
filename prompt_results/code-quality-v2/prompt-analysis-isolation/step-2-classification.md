# Step 2 — Classification

## Decision rules

A hit is a **concrete audit reference** (in scope) when it names, links, or
baselines a prompt folder or an audit output folder/file — e.g. `agent-readiness/`,
`agent-sales-readiness/`, `testing-readiness/`, `prompts/`, `sales-prompts/`,
`environmental-prompts/`, `extra-prompts/`, `testing_prompts/`, or
`findings-and-fixes.md`. Rule of thumb: if deleting the audit scaffolding would
make the line dangle, fail validation, or change a result, it is coupling.

A hit is a **legitimate concept** (keep) when the word describes an implemented
capability, a verification activity, or a design goal without naming an artifact:
provider `prompt` construction, benchmark `scenario` definitions, `readiness`
domain predicates, and `audit` as verification (security audit, chain audit,
NAV audit, checklist audit). The readiness docs in `lat.md/` are sanctioned
concept homes per the prompt, but they still cross the line when they hard-code an
output-folder path as the authoritative record.

Classification follows the prompt's "keep the concept, remove the coupling"
intent: the goal is to stop the product depending on audit artifacts, not to
erase the idea of readiness.

## Classification table

| # | Location (file:line) | Text / symbol | Class | Rationale |
|---|---|---|---|---|
| C-01 | `src/farmbench/core/rng.ts:20`; `src/farmbench/runner/scenario-library.ts:1,30,66,463,467,524-577`; `src/farmbench/runner/results.ts:149` | `scenario`, `scenarioId`, scenario families | **Keep — concept** | Benchmark scenario/determinism domain, not a prompt folder. (Prompt §3 step 1 asks for `scenario` search; all runtime hits are legitimate.) |
| C-02 | `src/farmbench/providers/**` (prior audit: `prompt.ts`, `session.ts`, `types.ts`) and provider prompt strings | `prompt` | **Keep — concept** | Model/provider prompt construction; verified by the clean `src/` grep for folder patterns. |
| C-03 | `scripts/check-security.ts:42-75`; `scripts/checklist-audit.ts:36,477,500`; `src/farmbench/engine/compliance.ts` chain audits; `src/farmbench/runner/results.ts:41` `buildRunNavAudit` | `audit` | **Keep — concept** | `audit` = verification activity in the product's own vocabulary. |
| C-04 | `tests/unit/engine/bees.test.ts:717`; `tests/unit/engine/livestock-breeding-health.test.ts:677`; `tests/unit/engine/phenology-maturity-sweep.test.ts:425` | `readiness` (derived split readiness, breeding readiness, fall biomass readiness) | **Keep — concept** | Domain predicates, not audit-folder lineage. |
| C-05 | `lat.md/lat.md:62-63`; `lat.md/validity-evidence.md:19` | `[[agent-readiness]]`, `[[testing-readiness]]`, `[[lat.md/agent-readiness.md#Counterfactual lens coverage]]` | **Keep — concept** | Wiki links resolve to `lat.md/` concept sections, not to output folders. |
| C-06 | `lat.md/code-quality-improvements.md:3` | "changes implemented from the read-only code-quality audits" | **Keep — concept (borderline)** | Generic provenance of implemented behavior; names no folder or file. |
| C-07 | `CHANGELOG.md:23,25,26` | `agent-readiness-v2`, `tests/unit/agent-readiness-*` | **Keep — history (out of scope)** | Immutable release record; rewriting it would falsify history. Prior audit F-06 agrees. |
| C-08 | `lat.md/agent-readiness.md:1-115`, `lat.md/testing-readiness.md:1-17` | readiness concepts, counterfactual lens coverage | **Keep the concept; reword the paths** | The idea of readiness is design intent; the literal folder paths at `agent-readiness.md:3,7,11,13,21,35,39,43,55,61,67,79,81,85,115` and `testing-readiness.md:5,17` are concrete references (F-04/F-05). |
| C-09 | `scripts/check-file-length.ts:22,24-30` | `AUDIT_OUTPUT_PREFIXES` + comment | **Remove / replace (in scope, HIGH)** | Concrete audit-folder string literals in a shipped gate; comment explicitly describes audit artifacts. |
| C-10 | `lat.md/environmental-systems.md:35` | `[[agent-environmental-readiness/IMPLEMENTATION-PLAN.md]]` | **Remove (in scope, MEDIUM)** | Direct link from a domain doc into audit output. |
| C-11 | `tests/unit/**` 14 `agent-readiness*` files + `wave-*` lineage; first-line docstrings at 8 locations; `describe` at `agent-readiness-wave-c.test.ts:11` and `wave-i-certifications-programs.test.ts:47,258,445`; glob at `lat.md/agent-readiness.md:21` | `agent-readiness`, `wave-N`, audit-wave lineage | **Reword (in scope, MEDIUM)** | Test naming/comments describe audit process, not behavior (prompt §4). Note `wave-N`/`vN` are softer lineage than literal folder names. |
| C-12 | `.gitignore:18` | `/agent-readiness` | **Config — out of explicit scope (LOW)** | Ignores audit output so it is not shipped; not in the prompt's enumerated search set, and removing it would un-ignore audit output. See F-06. |
| C-13 | `scripts/file-size-baseline.json` (current 23 entries) | no audit paths | **Clean — verified fixed** | Prior F-01 baseline coupling removed; the coupling moved into C-09. |

## Boundary statements

- "Agent readiness as a design goal" (C-08) is legitimate; "the 26 re-audits are
  recorded in `[[agent-readiness-v2/README.md]]`" (same doc, line 13) is a
  concrete dependency on an audit artifact.
- "`audit` as verification" (C-03) is in the product's own vocabulary; "`Prompt/
  agent audit output is generated analysis`" (C-09, line 22) is a description of
  scaffolding embedded in production tooling.
- Existing prompt folders and audit output folders are deliberately **not**
  touched; only product references to them are candidates for change.
