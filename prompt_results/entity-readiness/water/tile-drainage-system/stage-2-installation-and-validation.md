# Stage 2 — Installation and validation

**Stage verdict: Partially functional (source-verified).** Install, cost and
validation are live, but the design envelope is unpriced and second-install
rejection is generic.

## Trace

| Gate | Item | Evidence |
|---|---|---|
| Exposed | `install_tile`, `fieldWorkToolEntries` order 19, domain `field_work`, action `install_tile`, phase `M/A/E`; no required-arg group | `tools/registry/field-work.ts:1420-1655` |
| Schema | `fallbackInputSchema` closes over `TOOL_ARG_KEYS_BY_NAME.install_tile` (from `input-schema-fallbacks.json`), which declares `fieldId`, `field_id`, `spacingM`, `depthM`, `drainageCoefficientMmPerDay`, `tileCondition`, `waterwayCondition`, `waterwayFraction`, `wetSpotFraction` | `input-schema-fallbacks.ts:343-346`, `registry.ts:449-470` |
| Validate | `validateTileSystem(system)` rejects out-of-band spacing/depth/coefficient and non-integer/non-positive install cost, returning `VALIDATION_ERROR` with the message | `field-work.ts:1551-1565`, `tile-drainage.ts:121-166` |
| Geometry | `derivedDrainageGeometry({slopePct, soilClass})` derives `waterwayFraction` (≤0.25) and `wetSpotFraction` (0.06/0.12/0.2) from persisted `slopePctForField` and `soilClass`; caller override validated to 0..1 | `tile-drainage.ts:184-207`, `field-work.ts:1464-1555` |
| Gate | missing field id → `VALIDATION_ERROR`; unknown field → `VALIDATION_ERROR` (`field does not exist`); already tiled → `VALIDATION_ERROR` (`field is already tiled`); frozen ground (`soil.temperatureC <= 0`) → `VALIDATION_ERROR`; bad fractions/design → `VALIDATION_ERROR` | `field-work.ts:1436-1565` |
| Cost | `tileInstallationCostCents(field.acres, system)` = `round(acres × system.installCostCentsPerAcre)`; `installCostCentsPerAcre` is never read from input, so price is engine-owned at 95,000 ¢/acre | `field-work.ts:1589`, `tile-drainage.ts:210-222` |
| Cash | `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line`, `requiredCents`, `cashCents`, and no mutation | `field-work.ts:1590-1600` |
| Ledger | one `postLedgerEntry`: debit `structures`, credit `cash`; `finance.cashCents` set to `accountBalanceCents(ledger,'cash')` | `field-work.ts:1601-1620` |
| Persist | `installTile` writes `tileInstalled: true`, `tile: {...system}`, `installYearIndex: clock.yearIndex`, `tileCondition`, `waterwayCondition`; field record replaced immutably | `field-work.ts:1574-1590`, `tile-drainage.ts:228-247` |
| Idempotency | second call finds `tileInstalled === true` and returns before any ledger posting | `field-work.ts:1448-1454` |
| Observation | returned data includes `costCents`, `system`, geometry source, `tileCondition`, `waterwayCondition`; install preview on `get_field_status` | `field-work.ts:1623-1650`, `observe-views.ts:5639-5646` |

## Findings

- **F-01 (High)** — the in-band design is caller-selectable at a fixed price:
  `spacingM 5..60`, `depthM 0.3..3`, `drainageCoefficientMmPerDay 1..50` all
  cost the same 95,000 ¢/acre, and no other term (blowout risk, maintenance,
  repair) depends on design. The optimal call is the maximum coefficient.
- **F-08 (Low)** — already-tiled and unknown-field rejections use generic
  `VALIDATION_ERROR` although `ALREADY_INSTALLED` and `UNKNOWN_FIELD` are
  registered result codes.
