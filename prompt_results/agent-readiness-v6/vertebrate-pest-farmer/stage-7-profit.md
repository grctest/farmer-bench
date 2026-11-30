# Stage 7: Profit — vertebrate-pest-farmer

## Stage verdict

Not verifiable

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Sale/outlet + NAV tools present | source-verified |
| Reachable | Sale gates from persisted quality | source-verified |
| Executed | Ledger/NAV settlement live | source-verified |
| Effective | Scout fees + control costs + yield traced | source-verified |
| Observable | Ledger/scoring reads available | source-verified |
| Settled | Cash/NAV post once; invariants | source-verified |
| Repeatable | No persona counterfactual published | committed-artifact |

## Trace (source-verified)

Protected/unprotected field economics were traced through yield, sale gates, cash and NAV but not measured; the scripted-year baseline is a dated committed artifact and seed 1 is not persona-specific.

## Positive path

A paired protected-vs-unprotected lens would show a positive NAV delta on a reviewed seed.

## Negative / guard path

An unprotected arm shows a non-positive delta and fails closed.

## Exact source symbols

- `engine/ledger.ts#postLedgerEntry`
- `engine/scoring.ts#scoreFarmRun`
- `engine/state/invariants.ts#assertStateInvariants`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: No new-export symbol is wildlife-specific; re-verified authorities are `src/farmbench/engine/wildlife.ts#wildlifeTreatmentDecision` and `src/farmbench/engine/wildlife.ts#freshWildlifeObservation`.
Changed files: `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/systems.ts`. Historical stage analysis above is retained; no runtime probe was run.
