# Stage 2 — Oilseed lot units

Does the harvest path convert biological yield into pounds and bushels via
`oilseedLbPerBushel`, and does the lot retain a pounds-denominated value?

## Probe

```sh
bun run prompt_results/agent-sales-readiness-v2/65-oilseed-sunflower-buyer-farmer/probes/probe-oilseed-sunflower.seed1.ts 1
```

Fixed seed: `1` (direction stable on `2`).
Observed ledger delta: **0 c** at harvest (the probe does not run the full
season; it calls `applyCropWorkOrderCompletion` on a synthetic mature stand).
The downstream sale of this lot added cash (stage 3).

## Observed

The probe plants `sunflower` then completes a mature harvest through
`applyCropWorkOrderCompletion`:

| Field | Value |
|---|---|
| `lotId` | `L-WO-PROBE-HARVEST` |
| `unit` | `lb` |
| `quantity` | `70,279` lb |
| `testWeight` | `31.4` |
| `moisturePct` | `20` |
| `storageQuality.handlingClass` | `oilseed` |
| `grade` | `high moisture` |
| `valueCents` | `1,194,743` (≈ 17.0 c/lb book basis) |
| implied oilseed bushels | `70,279 / 30 = 2,342.6` bu |

`oilseedLbPerBushel('sunflower')` returns `30` (midpoint of the catalog 28–32
band). `oilseedLbPerBushel('sunflower_flowers')` returns `null`, so the
ornamental crop never picks up a grain test weight.

The whole-field path converts the combine's per-bushel dockage basis back to
the lot's per-pound unit (`crop-completion-harvest.ts:1156-1161`), and the zoned
path mirrors the same conversion (`crop-zone-commit.ts:505-511`).

## Verdict

**Works.** The lot is pounds-denominated, the 30 lb/bu basis is derived from
the catalog handling band, and the crop yield unit (`lb/ac`) is read from
`yield_ceiling` at planting (`crop-completion.ts:1153`).

## Source symbols inspected

- `src/farmbench/catalog/data/crops/sunflower.json`
- `src/farmbench/catalog/data/grain-handling.json`
- `src/farmbench/engine/crop-quality.ts#oilseedLbPerBushel`
- `src/farmbench/engine/crop-quality.ts#isOilseedWeightLot`
- `src/farmbench/engine/crop-completion-harvest.ts#applyCropWorkOrderCompletion`
  (oilseed weight at 784 / 1099; dockage conversion at 1156-1161)
- `src/farmbench/engine/crop-zone-commit.ts` (zoned oilseed dockage at 492-511)
- `src/farmbench/engine/crop-completion.ts` (`yieldUnit` at 1153)
- `src/farmbench/engine/markets.ts#MARKET_PRICE_UNITS` (`sunflower: 'lb'`)

## Findings

- The oilseed unit path is clean; no defect found in this stage.
- Two small hardening observations (see findings):
  - the harvested lot's book value is a cost basis, and the direct channel
    deliberately ignores it when a channel premium is present
    (`bookValueIsCostBasisOnly`), so an agent cannot infer settlement from
    `valueCents / quantity`;
  - `oil_crush` publishes no `accepted_grades` list, so an unexpected
    ornamental grade on a pound lot would be priced by the shared
    `GRADE_DISCOUNTS` table instead of being rejected.
