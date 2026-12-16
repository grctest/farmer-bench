# Stage 5 — Stacking

**Verdict: fully functional.** Conflict rules are symmetric, normalized across ARC/PLC keys, applied in every grant path, and rejections leave state unchanged.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `apply_grant`, ARC/PLC election path | source-verified |
| Reachable | pass | same prerequisites as the grant | source-verified |
| Executed | pass | `programStackingAllowed` called at `registry/programs.ts:571, 753, 793, 1277, 1480` | source-verified |
| Effective | pass | same-program duplicates conflict (`left === right`), ARC vs PLC on the same crop conflicts, CRP vs EQIP/ARC/PLC conflicts; `normalizeProgramId` maps `arc_plc:ARC:<crop>` to `arc` | source-verified |
| Observable | pass | `PROGRAM_CONFLICT` result names the conflicting applications | source-verified |
| Settled/durable | pass | rejection returns the original state; no partial application/funds mutation | source-verified |

## Trace

- Engine: `normalizeProgramId` (`programs.ts:54`), `programStackingConflict` (78), `programStackingAllowed` (108).
- Tool: `apply_grant` (`registry/programs.ts`), election handler (1160-1290).
- Persisted state: `applications`, `funds` unchanged on conflict.
- Observation: result data.
- Ledger/NAV: none on rejection.

## Notes

Bookkeeping keys are filtered from the stackable application set before the check (`stackableApplications`), so markers such as `fsa_paid:` or `program_docs_closed:` do not create false conflicts. ARC and PLC for different crops may coexist; ARC and PLC for the same crop may not.
