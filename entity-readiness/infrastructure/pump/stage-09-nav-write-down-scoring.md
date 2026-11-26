# Stage 09 — NAV, write-down and scoring — pump

Gate classification: **Not functional for this asset kind**. Evidence labels: source-verified = read from current src; committed-artifact = dated repo artifact; runtime-probed = executed (none here); historical = prior report/doc. No runtime success is claimed.

## Evidence matrix

| Evidence claim (label) | Source symbol / path |
|---|---|
| source-verified: NAV structures bucket prices `state.structures` only | `src/farmbench/engine/scoring.ts#collectRawSums:550-553` |
| source-verified: structure write-down loops `state.structures` only | `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown:340-344, #structureWriteDownCents:282-295` |
| source-verified: registration posts structures debit but creates no structure row | `src/farmbench/tools/registry/infrastructure.ts:127-159` |
| source-verified: `FAILED_BIN_SPOILAGE_STEP = 0.25` reaches storage and sale only for bin/silo | `src/farmbench/engine/infrastructure-assets.ts:601,610-629; tools/registry/storage.ts:1446; engine/market-system.ts:380` |
| source-verified: power availabilityFactor NAV bucket has no engine producer | `src/farmbench/engine/scoring.ts:446-453; lat.md/scoring.md#Optional NAV buckets` |
| committed-artifact: documented single-authority write-down | `lat.md/scoring.md#Single-authority valuation adjustments` |

## Full implementation trace

Public tool/action: none; NAV is computed by `computeNav`/`computeDetailedNav`.
Executed/effective: `collectRawSums` reads cash from `state.finance.cashCents` and structures from `state.structures[*].resaleValueCents`/`fullResaleValueCents`; `environmentalQualityBreakdown` adds one condition write-down per structure. No code path reads `extendedSystems.infrastructure.assets` for value. `FAILED_BIN_SPOILAGE_STEP` is scoped to `grain_bin`/`silo` and reaches the sale side only through `market-system.ts#...`; it does not price `pump`. The power `availabilityFactor` bucket defaults to 1 because no engine producer sets it, exactly as documented (source-verified).
Settlement/durability: registration and repair cash move through `postLedgerEntry` and `finance.cashCents` is recomputed from the ledger, so cash post once; there is no corresponding asset credit or write-down for this asset (finding F-03).
Observation: `get_detailed_nav`/score breakdowns contain no infrastructure-asset line.
Evidence class: source-verified; no runtime probe.

## Entity-specific conclusion (pump, due day 110)

PARTIAL live consumer: `field-work.ts#irrigate_field` reads `failedInfrastructureKinds(state, field.id)` and rejects with `IRRIGATION_ASSET_FAILED` when `well` or `pump` is failed (field-work.ts:172-179). This blocks creation of a new irrigation work order and names the failed assets. There is NO live read of pump condition for stock water (`livestock-tick.ts#...` reports stock-water loss from `water_system`, not from the pump asset), and no water-service field on `get_infrastructure_status`.

All claims above are source-verified unless a row says otherwise. No dispatcher probe was run, so reachability and success-path outcomes are source-derived only.
