# Stage 7: Profit — tile-drainage-farmer

## Stage verdict

Not verifiable

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Sale/outlet + NAV tools present | source-verified |
| Reachable | Sale gates from persisted quality | source-verified |
| Executed | Ledger/NAV settlement live | source-verified |
| Effective | Install/repair cash + capital value traced | source-verified |
| Observable | Ledger/NAV reads available | source-verified |
| Settled | Cash/NAV post once; invariants | source-verified |
| Repeatable | Reference baseline dated; no drainage lens | committed-artifact |

## Trace (source-verified)

Tiled/neglected/blocked-outlet/repaired economics were traced through workable days, yield, sale gates, maintenance cash, capital value and NAV but not measured; the baseline is a committed artifact and seed 1 is unprofitable.

## Positive path

A paired tiled-vs-control lens shows a positive NAV delta on a reviewed seed.

## Negative / guard path

A neglected arm shows a non-positive delta and fails closed.

## Exact source symbols

- `engine/ledger.ts#postLedgerEntry`
- `engine/scoring.ts#computeDetailedNav`
- `engine/state/invariants.ts#assertStateInvariants`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.
