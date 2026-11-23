# Step 5 — Link continuity

This step verifies that every wiki link in the non-test `lat.md/` docs still resolves after rewrites, and checks `lat.md/navigation.md` for subsystem moves/renames. The `lat` CLI is unavailable (see [step 4](step-4-section-hygiene.md)), so resolution was reproduced manually.

## Method

A read-only script extracted 2,680 `[[...]]` links from the 59 non-test docs and classified them:

| Link kind | Count | Verification |
|---|---|---|
| Source-symbol links (`src/...ts#Symbol`, `scripts/...ts#Symbol`) | 2,297 | Target file exists and symbol name present in source (class methods checked by final segment) |
| Doc/section links (`[[section]]`, `[[file#Heading#Sub]]`) | 113 | Target file exists and heading chain matches |
| Repository path links without `#` | included above | Path exists under project root or `lat.md/` |
| **Unresolved** | **2** | Detailed below |

All symbol links opened during this audit (e.g. `gates.ts#evaluateValidityGates`, `methodology.ts#METHODOLOGY_CHECKS`, `facade.ts#createRun`, `tick.ts#runTick`, `play.ts#runPlayCommand`, `check-reference-year.ts`) resolve. There is no evidence of a subsystem renamed in prose, so **`lat.md/navigation.md` needs no update** from this reconciliation; its task-to-module entries all point at live symbols.

## Issue L-01 — broken repository path link (Medium)

- **Location:** `lat.md/agent-readiness.md:49`.
- **Current:** `The set is indexed in [[prompts/environmental-prompts/README.md]] and is deliberately not yet run, so no agent-readiness/environmental-* audit folders exist.`
- **Evidence:** `prompts/environmental-prompts/README.md` does not exist; the real file is `environmental-prompts/README.md` (repo root). `ls prompts/` shows only numbered prompt `.md` files. `agent-environmental-readiness/` contains 55 audit folders, so the "not yet run" clause is also stale.
- **Effect:** dangling wiki link (a `lat check` failure) plus a false "not run" status for a completed audit family.
- **Proposed fix:** F-04 in [findings-and-fixes.md](findings-and-fixes.md).

## Issue L-02 — unresolvable illustrative placeholder (Low)

- **Location:** `lat.md/lat.md:5`.
- **Current:** ``Source modules carry `// @lat: [[section]]` backlinks to the section that describes their behavior.``
- **Evidence:** `[[section]]` resolves to no file and no heading. It is prose illustrating syntax, but a validator cannot distinguish it from a real link.
- **Effect:** a second dangling link; `lat check` cannot pass while it remains.
- **Proposed fix:** F-10 in [findings-and-fixes.md](findings-and-fixes.md).

## Improvement L-03 — link precision, not breakage (Low)

- **Location:** `lat.md/cli-and-operations.md:29`.
- **Current:** `[[src/farmbench/runner/play.ts#runPlayCommand]]` is credited with exposing "briefings, calls, and phase advancement" for human play.
- **Evidence:** that function (`:211-263`) executes one parsed line; the CLI `play` command that routes from `cli.ts:6,186` is `src/farmbench/cli/commands/play.ts#runPlayCommand:23`. Both exist, so the link is valid but imprecise for a "command surface" section.
- **Proposed fix:** F-06 in [findings-and-fixes.md](findings-and-fixes.md).

## Post-rewrite link safety

Every proposed rewrite in `findings-and-fixes.md` preserves existing wiki links. The two doc edits that touch links (L-01 → `[[environmental-prompts/README.md]]`, L-02 → a real example link) replace an unresolved target with a resolved one; none removes a link still needed by `navigation.md`. No `navigation.md` change is proposed.
