# Stage 6: Complication costs — routine-procedures-farmer

## Stage verdict

Partially functional (Medium RP-02)

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Complication record + treat action | source-verified |
| Reachable | Complication draw fires | source-verified |
| Executed | `applyRoutineProcedure` posts complication cost + treatment | source-verified |
| Effective | Health/condition loss + withdrawal live | source-verified |
| Observable | No follow-up alert (RP-02) | source-verified |
| Settled | Extra cash posted once | source-verified |
| Repeatable | Deadline written but unread | source-verified |

## Trace (source-verified)

A seeded complication adds `complicationCostCents`, a treatment record and withdrawal, and `followUpDueDay` is written on the record — but no alert or enabling tool reads that deadline (RP-02), so recovery depends on the agent remembering.

## Positive path

A due follow-up would raise a named `treat` alert.

## Negative / guard path

A clean herd produces no complication cost or alert (RP-02).

## Exact source symbols

- `engine/routine-husbandry.ts#applyRoutineProcedure:246-272`
- `engine/livestock-health.ts#recordTreatment`

## Stage finding

**RP-02 (Medium):** follow-up deadline unread.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) RP-02 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`, `src/farmbench/engine/livestock-welfare.ts#procedureSaleMultiplier`.
Changed files: `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`. Historical stage analysis above is retained; no runtime probe was run.
