# Step 1 — Search (current source)

Read-only grep for the audit vocabulary across production paths. Evidence: **[RT]** for command output, **[SRC]** for each hit confirmed by direct file read.

## Production code / scripts / tests / root docs
Query: `prompts/|testing_prompts/|environmental-prompts/|sales-prompts/|agent-readiness/|agent-sales-readiness/|testing-readiness/`

| Hit | Classification |
|---|---|
| `src/farmbench/runner/lifecycle-drivers-environmental.ts:1462` — `Sync: ids must match the numeric prefixes in sales-prompts/59-65.` | **Concrete audit-folder reference in runtime code** (finding 1) |
| `scripts/check-file-length.ts:25,28,31` — legacy `'agent-readiness/'`, `'agent-sales-readiness/'`, `'testing-readiness/'` entries | Gate-only string constants; functional gap closed by `:24` |
| `scripts/check-file-length.ts:24` — `'prompt_results/'` | Correct output-root exclusion (the fix) |

No hit in `tests/**`, `README.md`, `CONTRIBUTING.md`, or `docs/**`. No import, path constant, or user-facing tool message names an audit folder.

## Knowledge graph (`lat.md/**`, non-test files only)
| File:line | Reference |
|---|---|
| `agent-readiness.md:57,63` | `prompts/environmental-prompts/`, `sales-prompts/` |
| `agent-readiness.md:59,65` | `agent-environmental-readiness/`, `agent-sales-readiness` + result folder paths |
| `agent-readiness.md:121` | `agent-readiness/crops-only-farmer/findings-and-fixes.md` |
| `flowers.md:55` | `sales-prompts/59-65` |
| `testing-readiness.md:5,9` | `testing-readiness/README.md`, `testing_prompts/README.md`, `prompt_results/testing-readiness/<test>/` |

## `scenario` keyword
Present in domain code (`core/rng.ts` streams, `engine/scenario.ts`, opening scenarios, catalog schemas) and the generated manifest. [SRC] This is product vocabulary — difficulty tiers, opening scenarios, scenario-library run modes — and must not be removed (see `step-2-classification.md`).
