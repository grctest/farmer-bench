# Stage 3 — Call translation

Does `translatePerturbedCall` restore the canonical tool name and every argument field name exactly?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| Tool name restored | `name: canonicalToolName(call.name, id)` at `src/farmbench/runner/perturbation.ts:200` | source-verified |
| Called before dispatch | `canonicalCalls = rawCalls.map(call => translatePerturbedCall(call, options.perturbation))` at `src/farmbench/providers/session.ts:911-913` | source-verified |
| Hectares keys reversed | `area_hectares`/`areaHectares` → `acres` at `src/farmbench/runner/perturbation.ts:157-166` | source-verified |
| Other area keys only reversed when `unitsHint` true | `:167-175` | source-verified |
| Session call omits `unitsHint` | `src/farmbench/providers/session.ts:912` (two arguments) | source-verified |
| Display converts every `AREA_KEYS` entry | `displayAreaFields` `src/farmbench/runner/perturbation.ts:288-305`, `AREA_KEYS` `:274-285` | source-verified |
| Reordered keys | `reverseKeys` `:148-150`, `:195-197` | source-verified |

## Trace

- Tool/schema: provider call boundary.
- Registration/availability: `runProviderDay` (`src/farmbench/providers/session.ts:911`).
- Handler: `translatePerturbedCall`.
- Engine mutation: none; translation precedes `invokeBatch`.
- Scheduler/Night caller: none.
- Persisted state/invariants: translated args feed the canonical dispatcher.
- Observation/alert: not applicable.
- Ledger/NAV: a mis-translated area changes the mutation and thus ledger/NAV.
- Source symbol: `src/farmbench/runner/perturbation.ts#translatePerturbedCall`.
- Evidence class: source-verified.

## Result

Partially passes. Tool names round-trip exactly. Area arguments round-trip only for the `area_hectares`/`areaHectares` spellings; the displayed `acres`-family keys are converted to hectares on display but not back on submit (F-12-02).
