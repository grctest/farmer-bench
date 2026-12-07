# Stage 6: Enabling tools

Does each actionable slice name the tool that can act on it before the agent decides?

## Evidence matrix

| Slice | Enabling tool named | Evidence | Class |
| --- | --- | --- | --- |
| opportunities | yes, validated | `observe.ts:3213-3226` | source-verified |
| notices | yes, per notice when known | `observe-views.ts:3495-3506` | source-verified |
| alerts | yes, per alert | `observe.ts:3511-3519`; `observe-alerts.ts` | source-verified |
| herd care | yes but generic (`husbandry_task`) | `observe-views.ts:3184` | source-verified |
| crew standing duties | yes (`manage_workforce`) | `observe-views.ts:3091` | source-verified |
| readiness alternatives | **no** | `observe.ts:1241-1242,1366-1367` never populated | source-verified |

## Stage trace

- Tool/schema: `enablingTool?` on notice, alert, herd-care and crew rows.
- Handler: `validateRegisteredToolReference` / `resolveEnablingTool` normalise hints so a phantom tool is not advertised (`lat.md/tools.md` Tool contracts; `enabling-tool-integrity.ts`).
- Engine mutation: none.
- Observation/alert: herd care names one tool for every due reason; it cannot distinguish the chore.
- Ledger/NAV: n/a.

**Defect:** when an owner capability is blocked, readiness has no alternative field populated, so the named generic tool can be a dead end. See OS-01.

**Stage verdict: partially functional.**
