# Stage 3: Conservation gate

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Gate is inside `apply_eqip_preapproval` and `apply_grant` | `programs.ts:1469-1479`, `:991-995` |
| Reachable | Reads persisted compliance violations | `programs.ts:1469` |
| Executed | Only `kind === 'crp_planting'` is checked | same |
| Effective | A `crp_planting` violation returns `CONSERVATION_NONCOMPLIANCE` | `programs.ts:1470-1478` |
| Observable | Code + enabling tool returned | same |
| Settled | Nothing posts on refusal | same |
| Repeatable | Violations persist on the compliance seam | `lat.md/invariants.md` |

## Trace and notes

- **F-03 (Medium):** `evaluateExtendedProgram` receives `conservationCompliant` computed solely from `crp_planting` violations (`programs.ts:991-995`). Other compliance breaches (spray, wetland, filing) do not block EQIP, so the conservation gate is narrower than the program's own rule. The prompt's EQ-06.
- `evaluateExtendedProgram` itself only consumes the boolean (`programs.ts:602-604`), so the narrowness is in the caller's derivation, not the allocator.

Findings: F-03.
