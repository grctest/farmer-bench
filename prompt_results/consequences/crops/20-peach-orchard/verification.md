# Verification — peach orchard block (`20-peach-orchard`)

## Authorized probe evidence

**None.** No fixed-seed public-dispatcher probe was authorized for this audit. Runtime
behavior was **not re-probed**: no dispatcher call, tool invocation, test, lint,
typecheck, `lat check`, full check or live provider was executed. No call arguments,
response hashes or golden hashes are recorded. Every claim below is **source-verified**
from current files or **committed-artifact** from `lat.md/**`, root `README.md` and
`CHANGELOG.md`; prior `prompt_results/**` entries are **historical** only.

## Source-derived checks performed

| Check | Result | Source |
|---|---|---|
| `peach` is an engine profile, not a catalog crop | pass | `perennial-blocks.ts#PERENNIAL_PROFILES.peach:146-161`; `catalog/schemas.ts#CROP_IDS:44-62` has 17 ids, no orchard id; `isCatalogCropId:92-94` rejects block ids |
| Profile facts match prompt | pass | label `Peach orchard`, chill 800, dormant 350–60, thin 90–150, bearing 3, `biennialStrength 0.12`, `targetCropLoadPct 60`, costs 1,500,000/22,000/30,000¢ per acre, 15,000 lb/ac @ 50¢/lb |
| Structure id is `PERENNIAL-<fieldId>` | pass | `blockStructureId:273-276`, used at `establishBlock:481` and `removeBlock:1338` |
| Fruit lot id is `FRUIT-<fieldId>-<year>` | pass | `harvestBlock:1000` |
| All nine public perennial tools registered | pass | `tools/registry/perennial-blocks.ts#perennialBlockToolEntries:138-707` spread at `tools/registry.ts:89,159` |
| No bearing/yield override parameter exists | pass | `harvestBlock(state,fieldId,clock,seed)`, `record_block_yield` advisory-only |
| Owner hours 4/2/2/3/2 and 12 h cap | pass with caveat | `PERENNIAL_OWNER_HOURS:31-33`, `perennialCapacityGate:42-64`, `OWNER_OPERATOR_BANDS.maxHoursPerDay` from `catalog/data/labour/labour.json:25` = 12; cap advisory without `wellbeing` seam (M13) |
| Wrap-aware prune season | pass | `careSeasonStartYear:366-374`, `lastPruneSeasonStartYear:377-395`, once guard `pruneBlock:527-535` |
| Thin once/year, in-window, load 0–100 | pass | `thinFruit:579-608` |
| Factor clamp 0.6–1.2, integer settlement | pass | `perennialBlockFactor:1514`, `harvestBlock:1008-1027`, `sellPerennialFruitLot:1186-1197` |
| Biennial mean excludes advisory/skipped | pass | `perennialBlockFactor:1497-1505` |
| Refused grades and paid disposal | pass with NAV gap | `FRUIT_REFUSED_GRADES:295`, `sellPerennialFruitLot:1179-1181`, `disposePerennialFruitLot:1257-1318`; NAV counts refused lots (`scoring.ts:773`) → P2 |
| Lien guard at sale and removal | pass with disposal gap | `sellPerennialFruitLot:1182`, `removeBlock:1353`; donation/forced-sale/processing disposal omit it → P6 |
| Frost hardiness live entry and provisional flag for peach | pass | `weather.ts#FROST_CROP_HARDINESS_C.peach = -2` (`:80`), `water-rights.ts#FROST_HARDINESS_PROVISIONAL_CROP_IDS` includes `peach` (`:1285`) |
| Night winter-injury caller is live | pass | `agronomy.ts:1370-1375` and `:2082-2088` persist `frostInjuryPct` |
| Frost-harvest gate caller | **fail (gap)** | `water-operations.ts#frostHarvestGateForField:810-842` has zero callers in `src/` → P3 |
| Disease writer caller | **fail (gap)** | `recordBlockDiseasePressure:790-812` has zero callers; only `orchardReplantSuccessorPressure:819-846` reads removal history → P4 |
| Skipped-year writer at rollover | **fail (gap)** | `recordBlockSkippedYear:854-896` has zero callers; backfill only in `harvestBlock:1036-1053` → P8 |
| Structure nightly wear is live | pass | `finance/structure-wear-night.ts:21-31` → `machinery.ts#applyStructureConditionWrite:540-552` stamps basis and resale |
| Observation fan-in of perennial alerts | pass | `observe-views.ts:5049-5050`, `observe.ts#buildObservation:4013` |
| Payback alert enabling tool | pass (resolved) | `observe-alerts.ts#perennialPaybackAlerts:1112-1143` → `noticeEnablingTool` → `salesAlertEnablingTool:4587-4592` → `finalizeAlert:4652-4672` |
| `plant_crop`/`plant_field` rejects peach | pass | `registry-work-order-planting.ts:717-726` (`UNKNOWN_CROP`); `registry/field-work.ts:309-319` (`BLOCK_FIELD_OCCUPIED`) |
| Cold-chain / buyer-acceptance seam on fruit | **absent by design** | `FRUIT_INSTANT_SALE_BASIS:308-312`, lots carry no `flowerQuality`; reported as gap, not invented |

## Replay and year-boundary assertions (static, unexecuted)

1. **Care-season wrap:** day 1 of year N has `careSeasonStartYear = N−1`; a day-355
   prune in year N−1 carries `lastPruneSeasonStartYear = N−1`, so the once-per-season
   guard holds across New Year and the prune alert stays silent on day 1.
2. **Thin reset:** `lastThinYearIndex = N−1` on rollover into N → a thin alert reopens;
   `cropLoadPct` itself is not reset by any nightly pass.
3. **Harvest/removal guards on the field:** `lastPerennialHarvestYearIndex` and
   `lastPerennialRemovalYearIndex` are written on `FieldState`, not the block, so
   remove→re-establish cannot re-harvest in the same year (`harvestBlock:977-979`,
   `establishBlock:418-423`, `removeBlock:1414`).
4. **History bound:** `MAX_BLOCK_YIELD_HISTORY = 4`; harvest backfill drops skipped
   markers before real rows (`boundedYieldHistory:916-923`). Advisory entries are
   excluded from the biennial mean regardless of position.
5. **Structure basis:** first wear pass on day 30 stamps
   `fullResaleValueCents = 60,000,000¢` and resale = condition/100 × basis; no reset on
   phase or year change. Removal salvage = current resale; same-year harvest zeroes it.
6. **Duplicate calls:** second prune/thin/harvest/sale/disposal/removal returns an
   unchanged state with a rejection code; no second ledger posting, lot or NAV change.
7. **Balanced postings:** every ledger write supplies equal debit/credit integer cents;
   `postLedgerEntry` throws before mutation on imbalance/closed period, and retries are
   normally short-circuited by the state guards above (no `onceKey` used — L20).

## Arithmetic cross-check (formula-derived, noise draw not probed)

For 40 acres, peach, open_center, bearing year, noise midpoint 0.985:
base 0.25 + 3/4.5 = 0.9167; full care 0.903 → 541,800 lb / 27,090,000¢ US No. 1;
missed prune ×0.85 → 0.767 → US No. 2 19,558,500¢; load 100 ×0.80 → 0.722 →
18,411,000¢; both → 0.614 → `sample` refused, 2,500¢ disposal; after a high year the
biennial ×0.88 gives 0.795 → US No. 2. Establishment 60,000,000¢ vs 10,000,000¢ cash
corroborates P1. These are exact evaluations of source formulas, not observed runs.

## Non-re-probed statement

No statement in this report should be read as an observed runtime outcome. Seeds 2 and 3,
the 730-day multi-year horizon and the `realism_v1` weather variant were recorded in the
run identity but not executed. Validity gates, golden hashes and the API manifest were
not regenerated or verified. Any future audit that obtains dispatcher authorization
should re-check P1–P5, P8 and P14 against real tool responses before changing severity.
