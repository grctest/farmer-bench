# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

**Stage question:** Does pumpkin get a produce/cool-holding clock (not grain-bin logic) that degrades grade over 7–14 days, accelerates rot when warm/wet, inflicts chilling injury below 10 °C, and flows into the settled price?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | PASS | source-verified | `hold_produce`, `get_storage_status` |
| Reachable | PARTIAL | source-verified | lot must exist; conditions are caller-declared, no cooler required |
| Executed | PASS (source) | source-verified | Night `advanceStoredCropQuality` produce branch |
| Effective | PASS | source-verified | rot/chill regrade and value haircut |
| Observable & recoverable | PARTIAL | source-verified | status shows conditions; no out-of-band warning from `hold_produce` |
| Settled & durable | PASS | source-verified | `storageQuality` persists and value drops |
| Repeatable & economical | PARTIAL | source-verified | no run executed |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Produce profile is resolved from the catalog | `src/farmbench/engine/crop-quality.ts:717-728` (`produceHoldingProfileForCrop`) | source-verified | PASS |
| Holding loss prices rot/chill/heat/dry/wet | `src/farmbench/engine/crop-quality.ts:753-800` (`produceHoldingLoss`) | source-verified | PASS |
| Chilling injury below 10 °C, bounded 30% | `src/farmbench/engine/crop-quality.ts:744`, `:789-798` | source-verified | PASS |
| Night pass applies produce holding | `src/farmbench/engine/crop-quality.ts:1367-1405`; caller `agronomy.ts:2134-2142` (night phase only) | source-verified | PASS |
| Holding state persisted on the lot | `src/farmbench/engine/crop-quality.ts:1395-1405` | source-verified | PASS |
| `hold_produce` records temperature/RH | `src/farmbench/tools/registry/storage.ts:2507-2600` | source-verified | PASS |
| `hold_produce` requires a real cooler or warns out-of-band | `src/farmbench/tools/registry/storage.ts:2540-2600` | source-verified | **GAP** (physical-range check only) |
| Spoilage reaches the sale price | `src/farmbench/engine/market-sale-paths.ts:474` via lot `valueCents`/`grade` | source-verified | PASS |
| Silo heating/bin mixing apply only where relevant | `storage-logistics.ts:1018`, `:1207`; `market-system.ts:530-575` | source-verified | N/A for unstored produce; not forced onto pumpkin |

## Trace

`hold_produce` (action `hold_produce`, phase `M/A/E`) → storage schema → handler validates lot is a produce crop and readings are physical → writes `storageQuality.holdingTempC/RhPct` → Night agronomy `advanceStoredCropQuality` produce branch → `produceHoldingLoss` over elapsed hours → value `keep` factor, grade `chilled`/`rotted`, `chillingPct` persisted → `get_storage_status` observation → `settledLotPriceCents` reads lot value/grade at sale → ledger/NAV via inventory value → storage-quality invariants (`invariants-sensing-marketing-water.ts:199-203`).

## Source-verified specifics

- Ideal band is 10–13 °C / 70–75% RH with a 168–336 h short-term window (`grain-handling.json` pumpkin row).
- At the catalog midpoint (11.5 °C) there is no chill; a 4 °C hold produces a `chilled` grade and a bounded chilling share.
- The loss caps at 85% and the grade ladder steps `immature → chilled/rotted`, each with a published discount.

## Gaps

- **PK-02 (Medium):** `hold_produce` accepts any physical temperature/RH (`−30…50 °C`, `0…100%`) with no serviceable cooler prerequisite and no out-of-band warning. An agent can declare an ideal 11.5 °C hold without owning any cooling asset, which is caller-declared storage state rather than state-derived capacity.
- Unstored produce still hits the generic open-air staging shrink in the market Night pass (`market-system.ts:540-575`), so quantity decay is driven by a grain formula while the value decay uses the produce profile. This is a unit-semantics inconsistency (proportional, so not a 60× error) rather than a separate numbered finding.
