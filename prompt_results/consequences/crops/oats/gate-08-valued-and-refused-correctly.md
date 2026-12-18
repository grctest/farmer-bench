# Gate 8 — Valued and refused correctly (oats)

**Gate requirement:** all outlets consume the same grade, moisture, mould and
safety truth with the 32 lb/bu basis; no caller label upgrades a lot.

Identity: default audit identity. Runtime not re-probed.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `sell_spot`, `settle_elevator`, `haul_load`, `schedule_delivery`, `sell_direct`, `donate` |
| Registration and availability predicate | `sell_spot` phase `E`; logistics `M/A/E` `[source-verified: src/farmbench/tools/registry/markets-tool-sell-spot.ts:126-131;
  src/farmbench/tools/registry/logistics.ts:944-949, :1296-1301, :1404-1409]` |
| Handler | Spot sale handler; elevator settlement; haul order `[source-verified]` |
| Engine mutation | Inventory lot consumed; cash/receivable posted; buyer standing moved on a missed window `[source-verified]` |
| Scheduler/Night caller | Haul completion in scheduler; Night limit orders `[source-verified: src/farmbench/engine/market-system.ts:556]` |
| Persisted state | Lot consumption, ledger, buyer standing `[source-verified]` |
| Observation/alert | Sale readouts with `grade`, `mycotoxinRisk`, `dryingFeeCents`, `scaleShrinkPct` `[source-verified: src/farmbench/tools/registry/markets-tool-sell-spot.ts:920-952]` |
| Recovery action | Dry, aerate, isolate, contract, haul to another buyer (Gate 7) |
| Buyer/disposal gate | `assertLotSaleable` severe-moisture gate; buyer-standing block; sample cap; contract fallback `[source-verified: src/farmbench/engine/elevator.ts:446-504;
  src/farmbench/engine/buyer-standing.ts#buyerStandingBlock]` |
| Ledger/NAV settlement | Cash/receivable and lot removal; NAV reads inventory book value `[source-verified: src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents;
  lat.md/scoring.md]` |
| Evidence class | source-verified |

## The 32 lb/bu basis is honored (cross-cutting probe)

| Live seam | Oats basis | Evidence |
|---|---|---|
| Seed rate → seeds/ac | `2.5 bu/ac × 32 lb/bu × 15,500 seeds/lb = 1,240,000` | `[source-verified: src/farmbench/catalog/seed-populations.ts:89-98, :203-221]` |
| Harvest test weight band | published 32 lb/bu band; realized `30 + 6×quality`; US No. 1 floor `min(58, 32) = 32` | `[source-verified: src/farmbench/engine/crop-quality.ts:2668-2804]` |
| Harvest grade | passes the band's min/floor, never the 54/58 defaults | `[source-verified: src/farmbench/engine/crop-completion-harvest.ts:1456-1463;
  src/farmbench/engine/crop-quality.ts#harvestGradeForCrop]` |
| Residue mass | `BUSHEL_LB.oats = 32` | `[source-verified: src/farmbench/engine/crop-completion.ts:202-212, :540-552]` |
| Post-harvest kg↔bu | `BUSHEL_WEIGHT_POUNDS.oats = 32` via `bushelsToKilograms`/`kilogramsToBushels` | `[source-verified: src/farmbench/core/units.ts:29-45;
  src/farmbench/engine/postharvest.ts:218, :253, :288]` |
| Moisture bands | grade ceiling `min(15.5, 13) = 13`; safe max 13; drying gate 13 | `[committed-artifact: src/farmbench/catalog/data/grain-handling.json#oats;
  source-verified: src/farmbench/engine/crop-quality.ts:2643-2659]` |

No live oats call site was found replacing these with a 56/60 lb/bu default.
`harvestGrade`'s 54/58 defaults exist but both live call sites
(`crop-zones.ts:1367`, through `crop-zone-commit.ts:672`; `crop-quality.ts:2745`)
pass the crop-derived band `[source-verified]`.

## Same truth across outlets

- Grade and mycotoxin: every outlet reads the persisted lot grade and the same
  `mycotoxinRiskIndex` context (`effectiveGradeForLot`,
  `settlementGradeCapForLot`) and caps at `sample` at index ≥ 50
  `[source-verified: src/farmbench/engine/drying.ts:1382-1473;
  src/farmbench/engine/crop-quality.ts:2680-2725;
  src/farmbench/tools/registry/markets-tool-sell-spot.ts:591-628;
  src/farmbench/tools/registry/logistics.ts:1718-1726]`.
- Contract fallback: oats is in `CONTRACT_DISCOUNTED_CROPS`, so a signed buyer
  earns the full band and no buyer takes 0.8× (`CONTRACT_FALLBACK_FACTOR`); it
  is a price fallback, not a hard sale gate
  `[source-verified: src/farmbench/engine/timing-curves.ts:1047-1110]`.
- Food-grade oats premium: programme `food_grade_oats` (75 ¢/bu, 12–13%
  moisture, ≥32 lb/bu, cleanout evidence) is priced through elevator channel
  terms `[source-verified: src/farmbench/engine/specialty-contracts.ts:765-789;
  src/farmbench/tools/registry/logistics.ts:1588-1589]`.

## Defect: the same wet oats lot is charged different drying fees

| Outlet | Code | Oats 15% (gate 13) | Oats 16% (severe boundary) |
|---|---|---|---|
| `sell_spot` | profile fee band is `null` → passes `null` → flat `PROVISIONAL_ELEVATOR_DRYING_CENTS_PER_BU = 8` | 8 ¢/bu | 8 ¢/bu |
| `settle_elevator` | hardcodes `8` as cents/bu **per point** | 16 ¢/bu | 24 ¢/bu |

`[source-verified: src/farmbench/tools/registry/markets-tool-sell-spot.ts:486-556;
src/farmbench/tools/registry/logistics.ts:1654-1663;
src/farmbench/engine/elevator.ts:206-245, :27;
committed-artifact: src/farmbench/catalog/data/grain-handling.json#oats
(null fee and shrink bands)]`

The scale-shrink side is consistent (both read the null oats band as zero),
which makes the drying-fee divergence the only moisture charge that differs by
outlet. It is recorded as **F2**.

## Oats-specific refusal check

`cropQualityRefusal` has no oats branch: a mouldy or low-test-weight oats lot is
capped to `sample` (15% haircut) but is never hard-refused; the only hard block
is the 16% severe-moisture gate, which drying can clear
`[source-verified: src/farmbench/engine/crop-quality.ts:2309-2405]`. This is
consistent with the "discounted, not strict" oats design, but it means the
prompt's "feed-grade refusal" is realized as a feed-grade **price**, not a
refusal.

## Verdict

**Partial.** The 32 lb/bu basis and the shared grade/mould truth are honored, and
no caller label upgrades a lot. The outlet-dependent drying fee (F2) breaks the
"same truth at every outlet" requirement, and oats publishes no drying-fee or
shrink band for any outlet to follow.
