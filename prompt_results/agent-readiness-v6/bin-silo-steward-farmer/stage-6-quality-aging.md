# Stage 6 — Quality aging

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`advanceStoredCropQuality`, grain aging, mixing dockage, elevator moisture disposition into settled grade/value; storage-age thresholds, root-weight conversions, one writer per quality path.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | grade/status reads exposed. | source-verified |
| Reachable | derived from stored lots. | source-verified |
| Executed | Night aging writes grade. | source-verified |
| Effective | grade/value change; one writer. | source-verified |
| Observable/recoverable | status reflects grade. | source-verified |
| Settled/durable | grade persists with lot. | source-verified |
| Repeatable/economical | aging deterministic. | source-verified |

## Complete trace
- **Tool/action and schema:** storage/status reads; sale-grade reads.
- **Handler:** read tools.
- **Engine mutation:** `crop-quality.ts#advanceStoredCropQuality`.
- **Scheduler/Night caller:** Night quality pass.
- **Persisted state/invariants:** unique lot ids; `assertBinEntryState`.
- **Observation/alert:** grade in status.
- **Ledger/NAV:** grade feeds sale price via `settledLotPriceCents`.
- Exact symbols: src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality; src/farmbench/engine/markets.ts#grainGradeAfterAging; src/farmbench/engine/elevator.ts#settlementGradeAfterStorage; src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents.

## Positive path
Age a lot past its threshold; assert grade/value downgrade at sale.

## Negative / guard path
Sell a fresh lot; assert no aging dockage.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
