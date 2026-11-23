# Step 2 — Classification

## Decision rule

A hit is **legitimate** when it names a capability, domain predicate, or a
sanctioned documentation home for the readiness *concept*. It is a **coupling**
when it names a concrete prompt folder (`prompts/`, `testing_prompts/`,
`environmental-prompts/`, `sales-prompts/`, `extra-prompts/`) or a concrete audit
output folder/file (`agent-readiness/`, `agent-readiness-v2/`,
`agent-readiness-v3/`, `agent-sales-readiness/`, `testing-readiness/`,
`agent-extra-readiness/`, `agent-environmental-readiness/`), including an audit
audit-wave label used as a name.

The spec deliberately keeps the capability: §1 says `lat.md/agent-readiness.md`
and `lat.md/testing-readiness.md` document readiness concepts that "may be
documented, while keeping audit output folders out of code", and §4 says to "keep
the *concepts* when they are genuinely part of design intent". So the goal is to
sever references, **not** to delete the readiness concept documentation.

## Classification table

| Ref | Item | Class | Why |
|---|---|---|---|
| C-01 | `src/farmbench/providers/prompt.ts`, `session.ts`, `types.ts`, `mock.ts`, `ollama.ts`, `openrouter.ts`, `preflight.ts` — `buildDayPrompt`, `PROMPT_TEMPLATE_HASH`, `promptFingerprint`, `promptTokens`, `PROMPT_MISMATCH` | **Legitimate — keep** | Model-facing conversation prompts are the product's runtime input, not the analysis prompt folders. |
| C-02 | `src/farmbench/core/canonical.ts:176` — "prompts, transcripts, bundles, or leaderboards" | **Legitimate — keep** | Explains why canonical hashing avoids `localeCompare`; generic prompt data, not a folder. |
| C-03 | `src/farmbench/runner/perturbation.ts:36` — "Canonical prompts, tool names and arguments." | **Legitimate — keep** | Robustness perturbation profile description. |
| C-04 | `src/farmbench/runner/scenario-library.ts`, `src/farmbench/engine/scenario.ts`, `src/farmbench/engine/state/opening-scenarios.ts`, `src/farmbench/api-manifest.json:859-860`, `tests/property/engine/opening-scenarios.test.ts` — `scenario` | **Legitimate — keep** | Benchmark configuration axis (seed/driver/horizon), opening states, and scored sales-mechanic scenarios. Removing it would delete real product vocabulary. |
| C-05 | `buildRunNavAudit`, `auditChecklist`, `auditSecurity`, `stewardshipAudit`, work-order "auditNote", `scripts/realities_matrix.ts:212` `auditStatus` | **Legitimate — keep** | Domain/engineering audit *functions and records* (NAV reconciliation, compliance, security, stewardship), not references to the analysis folders. |
| C-06 | `tests/unit/engine/bees.test.ts:715` "derived split readiness", `advanced-reproduction.test.ts:65` "readiness floor", `livestock-breeding-health.test.ts:677` "breeding readiness gates the breed action", `phenology-maturity-sweep.test.ts:425` "Fall biomass readiness" | **Legitimate — keep** | Biological/domain predicates; the word "readiness" is system behavior. |
| C-07 | `lat.md/lat.md:62-63` — index entries for `[[agent-readiness]]` and `[[testing-readiness]]` | **Legitimate — keep (sanctioned home)** | The graph's own table of contents; these are the designated concept docs per §1/§4. |
| C-08 | `lat.md/agent-readiness.md`, `lat.md/testing-readiness.md` — `[[agent-readiness-v2]]`, `[[testing_prompts/README.md]]`, `[[sales-prompts/README.md]]`, etc. | **Legitimate — keep (sanctioned home)** | These two docs are explicitly named by the spec as the places where the readiness concepts belong. No removal proposed, except the broken link in F-02 (a defect independent of the concept). |
| C-09 | `CHANGELOG.md:22,24,25` — historical remediation entries | **Informational — keep** | Immutable release history; rewriting it would falsify the record. Out of the production-path scope of §4. |
| X-01 | `scripts/file-size-baseline.json:2-3` — two `agent-extra-readiness/.../probe-seed1*` paths | **COUPLING — remove/propose (F-01)** | Literal audit output paths in a production gate's baseline; the gate counts these analysis artifacts as oversized tracked files. |
| X-02 | `lat.md/agent-readiness.md:49` — `[[prompts/environmental-prompts/README.md]]` | **COUPLING — reword/retarget (F-02)** | Names a prompt-folder path and is broken (`lat check` error). Even in the sanctioned doc, the link points at audit scaffolding rather than a concept. |
| X-03 | `lat.md/scheduler.md:69` — `[[agent-readiness/large-crew-multi-foreman-farmer/findings-and-fixes.md]]` | **COUPLING — reword (F-03)** | An architecture doc defers its explanation to an audit output file instead of stating the implemented-state gap. |
| X-04 | `lat.md/crop-operations.md:51` — "This is tracked in `agent-readiness/greenhouse-specialty-crop-farmer/findings-and-fixes.md`." | **COUPLING — reword (F-04)** | A domain doc's "Remaining gap" is outsourced to an audit artifact. |
| X-05 | 8 test files with `agent-readiness-v2` / `agent-readiness` docstrings (step 1 list) plus `wave-a..i`, `P2`, `W7-W9`, `environmental-readiness` test filenames | **COUPLING (lower severity) — reword/rename (F-05)** | Test names and comments encode the audit remediation lineage rather than behavior/specs; §4 explicitly says test names should reference specs and behavior. Three `lat check` errors come from `wave I` @lat backlinks to nonexistent sections. |
| X-06 | `lat.md/agent-readiness.md:21` — glob `tests/unit/agent-readiness-*.test.ts` | **COUPLING (follow-on) — reword (F-05)** | Documentation names the audit-named test family; must be updated in the same pass as X-05. |

## Boundary conclusion

No runtime code needs to change for isolation: `src/**` has zero couplings, and the
generated manifest and tool docs are clean. All proposed edits are confined to
one script baseline config, three non-test doc lines (one of which is also broken),
and test naming/docstrings. The readiness concept docs themselves stay intact.
