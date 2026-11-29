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
