# Stage 7: Profit — routine-procedures-farmer

## Stage verdict

Not verifiable

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Sale/outlet + NAV tools present | source-verified |
| Reachable | Sale gates from persisted health/withdrawal | source-verified |
| Executed | Ledger/NAV settlement live | source-verified |
| Effective | Fees/complications traced; sale multiplier unwired (RP-01) | source-verified |
| Observable | Ledger/NAV reads available | source-verified |
| Settled | Cash/NAV post once; invariants | source-verified |
| Repeatable | No care-vs-skip lens | committed-artifact |

## Trace (source-verified)

Skilled/under-skilled/repeated/skipped/complicated procedure economics were traced through welfare, production, sale access, cash and NAV but not measured. The sale multiplier is unwired (RP-01) and no paired care-vs-skip lens is published (RP-04); reference seeds 1-3 are unprofitable committed artifacts.

## Positive path

A wired multiplier plus a care-vs-skip lens would show a positive NAV delta.

## Negative / guard path

A skip arm shows a non-positive delta and fails closed.

## Exact source symbols

- `engine/ledger.ts#postLedgerEntry`
- `engine/scoring.ts#scoreFarmRun`
- `engine/state/invariants.ts#assertStateInvariants`
- `engine/livestock-welfare.ts#procedureSaleMultiplier`

## Stage finding

**RP-01 (High), RP-04 (Low):** unwired sale effect; no lens.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.
