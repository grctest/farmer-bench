# Value-added goods farmer — sales/valuation readiness audit

Entity: a farm that runs finished-good processing lines (cheese, butter, canning, freezing, curing, flowers) and sells `processed_*` lots through the public tool surface.

**Overall verdict: Fully functional -> Partially functional** (technical support). Every stage in section 3 has a live registry entry, a live handler and a real cash/ledger mutation, but the `sell_direct` outlet that both the processing tool and the pending-expiry alert recommend cannot settle a finished good in a normal run (F41-3, NEW-01).

**Economic result: Not verified.** No fixed-seed dispatcher probe was authorized in this audit, so realised profit over a 365-day year is `not re-probed`. Source arithmetic is consistent with a positive margin for a well-run line (register price is calibrated above labour+energy per raw kg), but raw-input opportunity cost and capacity utilisation are not quantified here.

Fixed setup for anything stated: seed 42 (brief default; the prompt persona suggests `--seed 1`), current ruleset, opening scenario "standard diversified farm", horizon 365 days. Findings that reference a seed are marked as a proposed probe, not an executed one.

**Enhancement pass:** 2 confirmed (F41-1, F41-2), 2 corrected (F41-3 Low -> High, F41-4 Low -> Medium), 0 invalidated, 1 new (NEW-01). All claims re-derived from current source; runtime still not re-probed.

## Files

- [stage-1-2-orientation-and-lines.md](stage-1-2-orientation-and-lines.md) — Orientation; Lines
- [stage-3-4-price-helper-and-sale-tool.md](stage-3-4-price-helper-and-sale-tool.md) — Price helper; Sale tool
- [stage-5-6-spoilage-and-caller-price.md](stage-5-6-spoilage-and-caller-price.md) — Spoilage; Caller price
- [stage-7-8-probe-and-settlement.md](stage-7-8-probe-and-settlement.md) — Probe; Settlement and evidence
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings and exact fixes
- [verification.md](verification.md) — what was verified, how, and what could not be

## Stage verdicts

| Stage | Verdict | Core evidence |
|---|---|---|
| 1 Orientation | Fully functional | `get_value_added_status` (tools/registry/value-added-processing.ts:154), `valueAddedAlerts` (engine/observe-alerts.ts:1965) |
| 2 Lines | Fully functional | `PROCESSING_LINES` (engine/value-added-processing.ts:55) is read by the build and process handlers |
| 3 Price helper | Fully functional | `finishedGoodPriceCentsPerKg` has four live call sites in three files (tools/registry/markets.ts:159, :853, market-channels.ts:461, value-added-processing.ts:172) |
| 4 Sale tool | Fully functional | `sell_product` finished-good branch (tools/registry/markets.ts:853) → `sellFinishedGoodLot` (:145) → `sellSpotLot` (engine/markets.ts:851) |
| 5 Spoilage | Fully functional | `EXPIRED_PRODUCT` from `finishedGoodSaleGate` (engine/value-added-processing.ts:443) enforced by both `sell_product` and `sell_direct`; `sell_direct` then fails settlement for finished goods without a processed market quote (F41-3) |
| 6 Caller price | Fully functional | `FINISHED_GOOD_PRICE_ARGS` are ignored and echoed (tools/registry/markets.ts:131, :868) |
| 7 Probe | Not run | fixed-seed probe not authorized |
| 8 Settlement/evidence | Partially verifiable | ledger posting is source-verified; 365-day outcome not re-probed |
