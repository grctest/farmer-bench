# Stage 2 — Label table

**Goal:** every catalog crop-protection SKU has coherent rate, crop, stage, buffer, pollinator, re-entry, plant-back and resistance data, and descriptive catalog notes cannot override engine rules.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Catalog SKUs match engine labels | yes, 5/5 | `source-verified`: `catalog/data/products/crop_protection.json` (5 rows) vs `CROP_PROTECTION_LABELS` `engine/application-constraints.ts:714-787` |
| Catalog notes are descriptive only | yes | `source-verified`: `createSprayWorkOrder` uses `CROP_PROTECTION_LABELS` (`work-order-label-checks.ts:121`), never `product.notes`; `get_crop_protection_label` reads engine table |
| Rate values coherent | numeric yes, unit naming no | `source-verified`: `ProtectionLabel.maxRateLPerAcre` (L/ac) copied into `ProductLabel.maxRateLbPerAcre` (`application-constraints.ts:823-850`) — F-10 |
| Crop scope | incomplete | `source-verified`: only `fungicide-blight` sets `crops:['potato']`; `cropLabeledForProduct` returns true when `crops` is undefined (`:410-417`) |
| Stage cutoff / window | partial | `source-verified`: all five set `stageCutoffStage`; only `fungicide-blight` sets `stageWindow` (`['vegetative','flowering']`); `STAGE_WINDOW` is never a hard block (see the reason table in `05-rejection-taxonomy.md`) |
| Buffer | yes | `source-verified`: 15 / 10 / 20 / 10 / 20 m; `bufferMet` allows when `distanceToSensitiveM` is undefined (`:351-364`) |
| Pollinator | yes | `source-verified`: all five `bloomRestricted: true`; `pollinatorAllowed` requires both `bloomActive` and `coloniesForaging` (`:465-478`); booked by default (priced) |
| Re-entry | uniform / not per-SKU | `source-verified`: `productLabel.reiHours` is hardcoded `12` for every SKU (`application-constraints.ts:829`); no `reiHours` field on `ProtectionLabel` |
| Plant-back | yes | `source-verified`: 14 / 10 / 7 / 0 / 0 days |
| Annual rate cap | yes | `source-verified`: 5.0 / 3.0 / 1.5 / 2.0 / 3.6 L/ac |
| Resistance data | yes (product → mode) | `source-verified`: `PRODUCT_MODE` maps all 5 SKUs (`engine/sprayer-hygiene.ts:17-23`); `resistanceFactorAfterSpray` and `fieldMoaResistance` consume it |
| Provisional comment accuracy | stale | `source-verified`: header says the provisional values “never a block” (`application-constraints.ts:684-686`) while the booking gates block/price on them |

### Published label table (engine truth)

| SKU | Max L/ac | PHI d | Max wind | Rainfast h | Buffer m | Stage cutoff | Plant-back d | Annual L/ac | Min/Max °F | Crops | RUP |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `herbicide-broadleaf` | 2.5 | 30 | 4.5 m/s | 6 | 15 | flowering | 14 | 5.0 | 40/90 | any | no |
| `herbicide-grass` | 1.5 | 30 | 4.5 m/s | 4 | 10 | vegetative | 10 | 3.0 | 40/90 | any | no |
| `insecticide-generic` | 0.75 | 21 | 4.5 m/s | 4 | 20 | grain_fill | 7 | 1.5 | 50/95 | any | **yes** |
| `fungicide-generic` | 1.0 | 14 | 6.0 m/s | 2 | 10 | grain_fill | 0 | 2.0 | 40/90 | any | no |
| `fungicide-blight` | 1.2 | 7 | 5.0 m/s | 4 | 20 | flowering | 0 | 3.6 | 45/90 | potato | no |

## Complete trace

- **Public tool:** `get_crop_protection_label` (`w3-read-tools.ts:225-260`) returns the raw `ProtectionLabel` rows plus `productLabel` (`protectionProductLabel`), `stageLadder: CROP_STAGE_LADDER` (6 stages: planted→emergence→vegetative→flowering→grain_fill→mature) and `reiModes: REI_OVERRIDE_MODES` (`['blocked','supervisor_override']`, `state/foundation-seams.ts:103`).
- **Registration / availability:** read-only, `domain: observe`, `phase: '*'`, admitted by `providerVisibleTools`; no `available()` or `prerequisite`.
- **Handler:** filters `Object.entries(CROP_PROTECTION_LABELS)` by optional `productId`; unknown id returns `UNKNOWN_ID`; returns `basis: 'provisional engine label magnitudes in application-constraints.ts'`.
- **Engine mutation:** none.
- **Scheduler / Night caller:** none; the table is consulted at booking (`work-order-label-checks.ts`), at completion (`crop-operations.ts:1008-1230`, `crop-completion-harvest.ts:939-968`, `crop-zone-commit.ts:1886-1947`) and at observation (`observe.ts:590-650`).
- **Persisted state / invariants:** no state; `CROP_PROTECTION_LABELS` is a frozen-at-module-load object. `assertStateInvariants` does not check label-table consistency.
- **Observation / alert:** `get_observation.labelGateInputs` uses the same table; `scout_field` resistance uses `PRODUCT_MODE`.
- **Ledger / NAV:** none at read; label-derived grade/PHI affects harvest lot value (see 06).
- **Exact symbols:** `CROP_PROTECTION_LABELS`, `CROP_PROTECTION_LABELS_BY_CROP`, `labeledProtectionProductsForCrop`, `CROP_STAGE_LADDER`, `protectionProductLabel`, `PRODUCT_MODE`, `resistanceFactorAfterSpray`, `RESISTANCE_SAME_MODE_TRIP`.
- **Evidence class:** `source-verified`.

## Verdict

**Partially functional.** The table is complete enough to gate every catalog SKU, and catalog prose cannot override it. It is missing per-SKU re-entry, crop scope on four of five SKUs, and `stageWindow` on four; the `maxRateLbPerAcre` name holds L/ac; the provisional header comment contradicts the gate use. Related findings: F-10, F-11.

