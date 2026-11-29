# Stage 7: Profit — seed-supply-refuge-farmer

## Stage verdict

Not verifiable

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Sale/outlet + NAV tools present | source-verified |
| Reachable | Sale gates from persisted quality | source-verified |
| Executed | Ledger/NAV settlement live | source-verified |
| Effective | Prepaid/inventory value traced | source-verified |
| Observable | Ledger/NAV reads available | source-verified |
| Settled | Cash/NAV post once; invariants | source-verified |
| Repeatable | No seed-security lens | committed-artifact |

## Trace (source-verified)

Early/late/short/cancelled/compliant order economics were traced through planting, harvest, sale gates, prepaid/inventory value, cash and NAV but not measured; the baseline is a committed artifact and seed 1 is unprofitable.

## Positive path

A paired early-vs-late lens shows a positive NAV delta on a reviewed seed.

## Negative / guard path

A short/cancelled arm shows a non-positive delta and fails closed.

## Exact source symbols

- `engine/ledger.ts#postLedgerEntry`
- `engine/scoring.ts#scoreFarmRun`
- `engine/state/invariants.ts#assertStateInvariants`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.
