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

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField`, `src/farmbench/engine/soil.ts#slopePctForField`.
Changed files: `src/farmbench/engine/agronomy-field-weather.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/soil.ts`. Historical stage analysis above is retained; no runtime probe was run.
