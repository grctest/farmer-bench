# Stage 6 — Sale

**Verdict:** Partially functional. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `logistics.ts#settle_elevator:1292`; `markets-tool-sell-spot.ts#sell_spot`; specialty/direct outlets | parity surface | source-verified |
| Reachable | `lotId` admitted; `lender.ts#lienSaleGuard` | same gates | source-verified |
| Executed | `market-sale-paths.ts#settledLotPriceCents` | engine price | source-verified |
| Effective | grade/mycotoxin/drying/shrink from ticket, not caller label | source-verified |
| Observable | `ELEVATOR_REJECTED` → `manage_storage action=dry_batch` | actionable | source-verified |
| Settled | paid vs gross bushels reconcile; one posting | source-verified |
| Repeatable | second sale guarded | source-verified |

## Complete trace

`settle_elevator` and `sell_spot` share grade/lien/delivery/caller-price gates. `sell_spot` renames the preview discount but omits the explicit disclosure present at `observability.ts:1777` (V31-02, Low). No money-mint is source-verified.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER`, `src/farmbench/engine/calibrated-weather.ts#majorFloodTrafficabilityDays`. Historical stage analysis above is retained; no runtime probe was run.
