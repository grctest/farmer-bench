# Stage 4 — Spatial and setback interaction

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `kind === 'town'` unconditional exposure | `src/farmbench/engine/community.ts:554-562` | source-verified |
| 2.5 km weights risk only | `src/farmbench/engine/community.ts:588-607` | source-verified |
| Noise complaints resolve town by kind | `src/farmbench/engine/community.ts:679-684` | source-verified |
| No town-id donation/setback gate | `TO-01` | source-verified |

## Complete trace

- Towns are unconditionally drift-exposed (NB-02); distance only weights risk. Noise complaints do resolve a town neighbour by kind (`:679-684`), but that is a complaint target, not a distance gate.
- No tool resolves `neighbour-town` for a donation/setback consequence (TO-01).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Distance/water flags used — as weight only; hard town-facing gate — TO-01.

## Findings raised here

- NB-02 (Low), TO-01 (Medium).
