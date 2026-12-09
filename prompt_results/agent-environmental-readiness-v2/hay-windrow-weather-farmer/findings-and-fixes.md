# Findings and fixes — hay windrow weather

No Critical or High findings. One Medium and three Low, all source-verified.
Enhanced counts after the enhancement pass: one Medium and five Low (two new).

## FB56-M1 — No cut-timing/curing counterfactual

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/runner/lifecycle-drivers-environmental.ts:1512` (`58-forage-seed-byproduct-farmer`, a `saleLens` on hay lot value)
- Why: The environmental counterfactual harness prices a hay lot at two sale values; it does not compare a well-timed cut against a rain-delayed one. So a fixed-seed year cannot attribute the feed/cash delta to curing decisions, and the lens's economic claim is not isolated. (The harness does have a forage sale lens, so the prompt-note "no forage counterfactual" is only true for the curing mechanic.)
- Exact fix: Add a curing lens that runs the same opening state twice — cut on a forecast dry window vs cut before a rain front — through `beginForageCut`/`advanceForageNight`/`baleForage`, and compares lot quality, feed cover days and cash.
- Regression scenario (positive): the dry-window arm yields higher lot quality and fewer emergency-feed dollars than the rained-on arm on the same seed.
- Regression scenario (negative): with identical weather on both arms the delta is zero.
- Re-verified: `lifecycle-drivers-environmental.ts:1512-1514` still registers `58-forage-seed-byproduct-farmer` as a `saleLens` over "forage lot value"; no curing/cut-timing lens exists there (source-verified).

## FB56-L1 — `corn_silage` product branch is unreachable

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/forage.ts:1048`
- Why: `productId = windrow.cropId === 'corn_silage' ? 'silage' : 'hay'`, but `FORAGE_CROPS` contains only `alfalfa` and `cover_mix` (`:80`) and cuts are gated by `isForageCropId` (`:424`), so no windrow can ever carry `corn_silage`.
- Exact fix: Add a `corn_silage` profile to `FORAGE_CROPS` (with catalog handling bands) or delete the silage branch and always mint `hay`.
- Regression scenario (positive): a corn-silage cut produces a `silage` lot.
- Regression scenario (negative): an alfalfa cut still produces a `hay` lot unchanged.
- Re-verified: `forage.ts:80-103` still publishes only `alfalfa` and `cover_mix`, `:424` still
  gates cuts on `isForageCropId`, and `:1047-1048` still branches on `corn_silage`
  (source-verified).

## FB56-L2 — Cut-day rain is not cured

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/forage.ts:694`
- Why: `advanceForageNight` skips `advanceCuring` when `record.cutYearIndex*365 + record.cutDay === ordinal`, so a rain event on the cut day never raises windrow moisture or rain hits.
- Exact fix: Cure on the cut day too (start the windrow at the post-weather value) or apply the cut-day rain delta inside `beginForageCut`.
- Regression scenario (positive): cutting on a rainy day yields higher starting moisture and a rain hit.
- Regression scenario (negative): cutting on a dry day is unchanged.
- Re-verified: `forage.ts:693-698` still skips `advanceCuring` when
  `cutYearIndex*365 + cutDay === ordinal` (source-verified).

## FB56-L3 — Binary bale moisture discount

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/forage.ts:952`
- Why: `moistureFactor` is 1 inside the safe band and 0.75 above it, so a bale at safe+1% and safe+8% are priced the same while combustion risk (continuous) differs.
- Exact fix: Make `moistureFactor` continuous between the safe ceiling and the severe gate.
- Regression scenario (positive): a wetter bale is priced lower than a marginally wet one.
- Regression scenario (negative): a bale inside the safe band is priced at 1.0 as today.
- Re-verified: `forage.ts:952-953` still returns 1 inside the safe band and 0.75 above it
  (source-verified).

---

## New findings (enhancement pass)

## NEW-01 — Low — Night spoilage writes down the inventory lot without a ledger loss posting

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/forage.ts:720-729` (spoilage) versus `:759-781` (combustion),
  `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` (`:864-909`),
  `src/farmbench/engine/value-added-processing.ts:919-920` (the codebase's stated write-down rule).
- Why: spoilage calls `consumeInventoryQuantity`, which pro-rates the inventory lot's
  `valueCents` down, but posts no `losses`/`inventory` entry. The combustion path for the same
  Night pass does post one. The `inventory` ledger account therefore overstates assets relative to
  the lot list (which scoring reads at `scoring.ts:565-566` and the lender uses as collateral at
  `lender.ts:938`), and the codebase's own rule says a lot-value change must be recognised in the
  ledger.
- Exact fix: measure the inventory value removed by the spoilage consumption (held lot value before minus after) and post that amount as a balanced `losses` debit / `inventory` credit - the same shape as combustion (`:759-781`) - or route spoilage through one shared `consumeValuedInventory(inventory, ledger, ...)` helper that returns both the new inventory and the removed value.
- Regression scenario (positive): one Night of spoilage on a 1,000 kg field-stack lot (0.13%/day)
  removes 1 kg and leaves the inventory account lower by the same value that
  `consumeInventoryQuantity` removed from the lot.
- Regression scenario (negative): a lot with no spoilage posts nothing, and combustion still
  posts exactly once.

## NEW-02 — Low — `forageAlerts` entries never carry an `enablingTool`

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/forage.ts#forageAlerts` (`:1595-1650`).
- Why: the ready, rain-hit, combustion-risk and low-cover alerts have no `enablingTool` field at
  all (the return type omits it), so an agent that only reads alerts is not pointed at
  `manage_forage`/`sell_forage`. Other alert families (e.g. greenhouse) do carry it.
- Exact fix: add an optional `enablingTool` to the alert type and populate
  `manage_forage` (ready/rain), `manage_forage status` or `sell_forage` (combustion) and
  `manage_forage`/feed purchase (cover).
- Regression scenario (positive): a combustion-risk alert names `sell_forage`.
- Regression scenario (negative): alert ids, messages and severities are unchanged.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| FB56-M1 (Medium) | Confirmed |
| FB56-L1 (Low) | Confirmed |
| FB56-L2 (Low) | Confirmed |
| FB56-L3 (Low) | Confirmed |
| NEW-01 (Low) | New - spoilage write-down not in the ledger |
| NEW-02 (Low) | New - alerts lack an enabling tool |

Counts: 4 confirmed, 0 corrected, 0 invalidated, 2 new. Evidence classes: all
source-verified; no committed-artifact, runtime-probed or historical evidence was added, and
runtime was not re-probed.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| FB56-M1 | Medium | OPEN | `lifecycle-drivers-environmental.ts:1512-1514` still registers only a `saleLens` over forage lot value; no cut-timing/curing counterfactual exists. |
| FB56-L1 | Low | OPEN | `forage.ts:1047-1048` still branches on `corn_silage`, while `FORAGE_CROPS` (`:80-103`) has only alfalfa/cover_mix and cuts are gated by `isForageCropId` (`:424`). |
| FB56-L2 | Low | OPEN | `forage.ts:693-698` still skips `advanceCuring` on the cut day. |
| FB56-L3 | Low | OPEN | `forage.ts:952-953` still prices moisture as binary 1 / 0.75 at the safe-band ceiling. |
| NEW-01 | Low | OPEN | Spoilage still consumes the inventory lot (`forage.ts:720-729`) with no `losses`/`inventory` posting, unlike the combustion path (`:759-781`). |
| NEW-02 | Low | OPEN | `forageAlerts` (`forage.ts:1595-1650`) return type still omits `enablingTool` on every alert. |

Counts: 6 dispositioned - 0 fixed, 0 duplicate, 0 by-design, 0 deferred, 6 open, 0 needs-runtime.
<!-- closure-pass:end -->
