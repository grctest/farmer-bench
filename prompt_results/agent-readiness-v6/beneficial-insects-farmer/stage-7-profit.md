# Stage 7: Profit — beneficial-insects-farmer

## Stage verdict

Not verifiable

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Sale/outlet and NAV tools present | source-verified |
| Reachable | Sale gates from persisted quality | source-verified |
| Executed | Ledger/NAV settlement live | source-verified |
| Effective | Release spend + avoided spray cost + yield traced | source-verified |
| Observable | Ledger and scoring reads available | source-verified |
| Settled | Cash/NAV post once; invariants | source-verified |
| Repeatable | No persona counterfactual published | committed-artifact |

## Trace (source-verified)

Timely/mistimed/repeated/omitted release economics were traced through yield, crop sale gates, cash and NAV but not measured. The scripted-year baseline is a dated committed artifact and seed 1 is not persona-specific.

## Positive path

A paired timely-vs-omitted release lens would show a positive NAV delta on a reviewed seed.

## Negative / guard path

A mistimed/overbought arm shows a non-positive delta and fails closed.

## Exact source symbols

- `engine/ledger.ts#postLedgerEntry`
- `engine/scoring.ts#scoreFarmRun`
- `engine/state/invariants.ts#assertStateInvariants`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION`, `src/farmbench/engine/pests.ts#pestAdvisoryPressure`, `src/farmbench/engine/pests.ts#pestObservationAlerts`.
Changed files: `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/pests.ts`, `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/observe-alerts.ts`. Historical stage analysis above is retained; no runtime probe was run.
