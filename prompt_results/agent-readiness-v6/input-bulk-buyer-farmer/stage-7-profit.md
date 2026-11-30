# Stage 7: Profit — input-bulk-buyer-farmer

## Stage verdict

Not verifiable

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Sale/outlet + NAV tools present | source-verified |
| Reachable | Sale gates from persisted quality | source-verified |
| Executed | Ledger/NAV settlement live | source-verified |
| Effective | Consumption/work completion traced | source-verified |
| Observable | Ledger/NAV reads available | source-verified |
| Settled | Cash/NAV post once; invariants | source-verified |
| Repeatable | No purchase-timing lens | committed-artifact |

## Trace (source-verified)

Bulk/just-in-time/shocked/overbought strategies were traced through consumption, work completion, sale gates, cash and NAV but not measured; the only persona lens covers tiering, not timing, and the baseline is a committed artifact.

## Positive path

A paired timing lens shows a positive NAV delta on a reviewed seed.

## Negative / guard path

An overbuying arm shows a non-positive delta and fails closed.

## Exact source symbols

- `engine/ledger.ts#postLedgerEntry`
- `engine/scoring.ts#computeDetailedNav`
- `engine/state/invariants.ts#assertStateInvariants`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_RATE_PER_DAY`, `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_MAX_CENTS_PER_NIGHT`.
Changed files: `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/systems.ts`, `src/farmbench/engine/finance/obligations-night.ts`. Historical stage analysis above is retained; no runtime probe was run.
