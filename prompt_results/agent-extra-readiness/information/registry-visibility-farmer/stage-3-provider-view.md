# Stage 3 — Provider view

Does `providerVisibleTools` hide only gated placeholders, not usable info tools?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| `providerVisibleTools` returns non-placeholder tools | `src/farmbench/tools/registry.ts:773-780` | source-verified |
| Its live callers | `production-verifiers.ts:83`, `evidence.ts:444`, `capabilities.ts:245` (validity evidence only) | source-verified |
| Actual provider schemas | `providerToolsForSession` `src/farmbench/providers/prompt.ts:1057-1076` | source-verified |
| Provider schemas source | `exportToolSchemas()` = non-placeholder tools (`registry.ts:843-859`) intersected with `availableTools(session)` (`prompt.ts:1061-1068`) | source-verified |
| No placeholders currently exist | grep `placeholder: true` finds none under `src/farmbench/tools` | source-verified |

## Trace

- Tool/schema: provider tool projection.
- Registration/availability: `exportToolSchemas`, `availableTools`.
- Handler: none.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: none.
- Observation/alert: native tool schema list.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/providers/prompt.ts#providerToolsForSession`.
- Evidence class: source-verified.

## Result

Functional for visibility (placeholders are excluded by `exportToolSchemas`), but `providerVisibleTools` is not on the provider path despite the doc claim (`lat.md/tools.md:7`). See F-13-01.
