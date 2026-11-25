# Step 5 — Link continuity

This step verifies that every wiki link in the non-test `lat.md/` docs resolves, and checks whether `lat.md/navigation.md` needs an update after prose rewrites. The `lat` CLI is unavailable ([step 4](step-4-section-hygiene.md)), so resolution was reproduced manually.

## Method

A read-only Python pass over the same 61 docs extracted **2,791** `[[...]]` links. For each link it resolved repo paths under the project root and `lat.md/`, matched bare names against unique doc basenames, and verified heading chains (for `[[file#Heading#Sub]]`) or symbol names in source files (for `[[src/...ts#Symbol]]` / `[[scripts/...ts#Symbol]]`).

## Results

| Link kind | Verification | Unresolved |
|---|---|---|
| Source-symbol links (`src/...ts#Symbol`, `scripts/...ts#Symbol`) | Target file exists and symbol text present | 0 |
| Doc/section links (`[[section]]`, `[[file#Heading#Sub]]`) | Target file exists and heading chain matches | 0 |
| Repository path links without `#` | Path exists under project root or `lat.md/` | 0 |
| **Total unresolved** | | **0** |

Raw output: `broken links: 0` (see [validation-evidence.md](validation-evidence.md)).

## Drift versus the earlier audit

The prior audit reported two unresolved links. Both are now fixed in the current tree:

- `lat.md/agent-readiness.md:49` previously pointed at `prompts/environmental-prompts/README.md` (nonexistent) and claimed no `agent-environmental-readiness/` folders existed. Current `lat.md/agent-readiness.md:47,49` reads `The 55 prompts in \`prompts/environmental-prompts/\` …` and `The 55 prompts are audited in \`agent-environmental-readiness/\` (55 scenario folders)` — both real paths — and links `[[environmental-systems]]` / `[[weather]]`, which resolve.
- `lat.md/lat.md:5` previously used an illustrative `[[section]]` placeholder. It now uses `[[navigation]]`, a real section.

No new broken link was introduced by subsequent edits; all proposed rewrites in [step 3](step-3-rewrite-stale-claims.md) preserve existing wiki links and introduce none.

## Link-precision note (not a breakage)

`lat.md/cli-and-operations.md:29` says `[[src/farmbench/runner/play.ts#runPlayCommand]]` "executes each briefing/call/phase line through the same registered tools a model uses". That function executes one parsed line (`runner/play.ts:211-263`); the readline loop lives in `runner/play.ts#runPlayCli:266-279`, while the CLI entry is `cli/commands/play.ts#runPlayCommand:23`. The link resolves, and the description is defensible as repeated invocation, but adding the loop symbol would be more precise. This is an optional Low-value refinement, not a reconciliation blocker.

## navigation.md

No subsystem was moved or renamed by this reconciliation; every entry in `lat.md/navigation.md` still resolves. **No `navigation.md` change is proposed.**
