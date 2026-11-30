# Stage 7: Profit — colostrum-neonatal-farmer

## Stage verdict

Not verifiable

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Sale/outlet + NAV tools present | source-verified |
| Reachable | Sale gates from persisted withdrawal/health | source-verified |
| Executed | Ledger/NAV settlement live | source-verified |
| Effective | Treatment cost/withdrawal traced; colostrum cost absent (CN-D) | source-verified |
| Observable | Ledger/NAV reads available | source-verified |
| Settled | Cash/NAV post once; invariants | source-verified |
| Repeatable | No neonatal lens | committed-artifact |

## Trace (source-verified)

Timely/missed/poisoned/unassisted birth economics were traced through surviving productive head, treatment cost, withdrawals, cash and NAV but not measured; colostrum itself has no cash trace (CN-D) and no paired lens exists (CN-G).

## Positive path

A neonatal lens would show a positive survival/NAV delta for timely care.

## Negative / guard path

A missed-care arm shows a non-positive delta and fails closed.

## Exact source symbols

- `engine/ledger.ts#postLedgerEntry`
- `engine/scoring.ts#scoreFarmRun`
- `engine/state/invariants.ts#assertStateInvariants`
- `runner/scenario-library.ts#V6_PERSONA_LENS_IDS`

## Stage finding

**CN-D (Medium), CN-G (Low):** no colostrum cost; no lens.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) CN-D, CN-G map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-nutrition.ts#colostrumStatus`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`.
Changed files: `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-constants.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Historical stage analysis above is retained; no runtime probe was run.
