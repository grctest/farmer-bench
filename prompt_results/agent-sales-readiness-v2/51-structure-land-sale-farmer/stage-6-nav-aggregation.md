# Stage 6 — NAV aggregation

## Scope

`collectRawSums` structures bucket: is structure value realisable at all through
a tool?

## Source chain

`collectRawSums` (`src/farmbench/engine/scoring.ts`, line ~847) builds the
`structures` bucket as:

```
Σ structureNavBasisCents(structure)        // fullResaleValueCents when stamped
+ unlinkedInfrastructureAssetNavCents     // infrastructure assets not linked to a structure
+ manureFacilityNavCents
+ fieldTileNavCents                       // installed tile drainage (line ~823)
```

- `structureNavBasisCents` (line ~458) returns `fullResaleValueCents`, i.e. the
  bucket carries the **full-condition** basis.
- The condition write-down is booked separately by
  `environmentalQualityBreakdown` (`structureConditionCents` via
  `structureWriteDownCents`, line ~467), so holding NAV nets to the
  condition-scaled resale that `sell_structure` pays.
- Forced liquidation applies `structures: 0.5`
  (`FORCED_LIQUIDATION_HAIRCUTS`).

## Runtime evidence (seed 1)

Opening state:

- `nav.structures` = 9,659,882 (Σ full structure basis 9,327,382 + unlinked
  `silo` 332,500)
- `nav.environmentalQuality` = −2,900,182 (condition write-downs)
- `nav.infrastructureAssetNavCents` = 665,000 (`grain_bin` 332,500 linked +
  `silo` 332,500 unlinked)
- `nav.fieldTileNavCents` = 0

After a structure sale (`perimeter_fence`, condition 60):

- `structures` −666,667, `environmentalQuality` +266,667, cash +373,000,
  total −27,000 (= commission 12,000 + transport 15,000). The bucket reconciles
  to the settlement exactly.

After `install_tile` on `F-001` (40 acres, 3,800,000c):

- `fieldTileNavCents` 3,800,000 and `structures` +3,800,000.
- `sell_land` `home_place_40` → `structures` −3,800,000 and
  `fieldTileNavCents` 0, with `netCashCents` unchanged at 7,197,120. The tile
  investment is written off with **no cash consideration**: the land quote is
  computed from the parcel book value only.

Unlinked infrastructure asset:

- `dispose_infrastructure_asset` `silo` → `OK`, `disposed: true`, no cash
  posted; `infrastructureAssetNavCents` drops from 665,000 to 332,500. The
  asset's 332,500c NAV inside `structures` has no cash outlet; it can only be
  written off.

## What works

- The `structures` bucket is real for the six structures: `sell_structure`
  converts them to cash, and the NAV delta matches the engine quote minus
  commission and transport.
- The bucket/sub-bucket reconciliation (`structures`,
  `infrastructureAssetNavCents`, `fieldTileNavCents`) is published on
  `computeNav`, so an auditor can see where value sits.

## What is broken or missing for an AI agent

- **High:** installed tile drainage is included in `structures` but is not
  priced into the land sale quote; selling the parcel silently destroys that
  NAV.
- **Medium:** unlinked infrastructure assets (the opening `silo`) are priced in
  `structures` but have no cash sale path (`dispose_infrastructure_asset` posts
  zero cash).
- The `structures` bucket carries the full-condition basis while the sale pays
  the condition-scaled resale; an agent reading `get_nav_breakdown` sees a
  higher number than the cash it can realise unless it also reads the
  `environmentalQuality` write-down.

## How to fix

- `src/farmbench/tools/registry/leases.ts` `sell_land`: include per-field tile
  value in the sale quote (or post an improving-realisation ledger entry), or
  move field tile out of `structures` into a parcel-linked bucket that
  transfers with the land.
- `src/farmbench/tools/registry/infrastructure.ts`
  `dispose_infrastructure_asset`: post a salvage proceeds entry (or a
  `sell_infrastructure_asset` action) so the asset's NAV can be converted to
  cash instead of written off.
- Document in `lat.md/scoring.md` that the `structures` bucket is full-condition
  basis and that the condition difference lives in `environmentalQuality`.

