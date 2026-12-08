# Findings and fixes

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

Counts: Critical 0, High 0, Medium 2, Low 1.
Enhanced counts: Critical 0, High 0, Medium 3, Low 3 (confirmed 2 / corrected 1 / invalidated 0 / new 3).

---

## F14-04 (Medium) - `sell_fish` cannot target a lot; sale is FIFO

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/crop-animal-expansion.ts:668-697`, `src/farmbench/engine/animal-enterprises.ts#sellFish` (1574).
- Why: the handler takes only `quantityLb`; the caller `lotId` is documented as ignored. Lots are consumed in array order (`1606-1647`), so an agent cannot choose to sell a lower-grade or older lot first, and grade/value of the sale depend on array order rather than intent. The original claim that value is not bound to the persisted lot is no longer true (`perLb = lot.valueCents/lot.quantity`, `1615-1618`).
- Exact fix: accept an optional `lotId` in `sellFish` and restrict consumption to that lot (validating it is a fish lb lot), falling back to FIFO only when omitted; keep the lien guard over all lots.
- Positive regression: given two fish lots of different grade, `sell_fish lotId=<B>` consumes B and credits B's value.
- Negative regression: an unknown or non-fish `lotId` is rejected without consuming inventory; omitting `lotId` still sells FIFO.

Re-verified: `src/farmbench/engine/animal-enterprises.ts#sellFish` (1574-1671): the handler takes no `lotId`, the FIFO loop is `1606-1647`, and `perLb = lot.valueCents / lot.quantity` is `1615-1618` (source-verified). The prompt note that `lotId` is used for `lienSaleGuard` is stale: `fishLienSaleGuard` takes no lot id and checks every fish lot (`engine/lender.ts:834-844`), and the registry ignores the caller lot id (`tools/registry/crop-animal-expansion.ts:668-697`, comment `:670-673`). The fix as written is valid.

---

## F14-07 (Medium -> Low) - one dead fish lot blocks every fish sale

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/animal-enterprises.ts:1586-1599`.
- Why: before checking the requested quantity, the handler refuses if **any** fish lot has `quantity <= 0` or grade `dead`. A single dead lot therefore makes all healthy fish unsaleable, and the suggested enabling tool (`harvest_fish_pond`) does not clear the dead lot. This is a material agent dead-end.
- Exact fix: filter dead/zero lots out of the saleable set (or skip them) and only refuse when the requested quantity cannot be met from saleable lots; expose the dead quantity separately.
- Positive regression: with one dead lot and one healthy lot, a sale of healthy pounds succeeds and leaves the dead lot untouched.
- Negative regression: requesting more pounds than the healthy lots hold still returns `INSUFFICIENT_INVENTORY`.

Correction (source-verified): the guard is real (`animal-enterprises.ts:1586-1599`) but latent. No current producer stamps a fish lot grade `dead` or leaves a zero-quantity fish lot: harvest grades only A/B/C (`:1356-1366`) and `sellFish` removes fully consumed lots (`:1640`). It can only trigger from persisted/legacy state, so the reachable friction is Low; the wrong enabling hint (`harvest_fish_pond` does not clear a dead lot) remains valid.

---

## F14-08 (Low) - wrong enabling tool on fingerling cap rejection

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/animal-enterprises.ts:1246-1251`.
- Why: `FINGERLING_CAP_EXCEEDED` returns `enablingTool: 'build_fish_pond'`, but building another pond is not the remedy for over-stocking an existing pond; the agent should lower the fingerling count.
- Exact fix: return an enabling hint of `stock_fish_pond` with the per-acre cap in `details`, or omit `enablingTool`.
- Positive regression: the rejection includes `maxFingerlings` and does not send the agent to build.
- Negative regression: a valid fingerling count still stocks successfully.

Re-verified: `animal-enterprises.ts:1246-1252` still returns `FINGERLING_CAP_EXCEEDED` with `enablingTool: 'build_fish_pond'`; the fix as written is valid (source-verified).

---

## New findings (enhancement pass)

## NEW-01 (Medium) - C-grade fish lots are permanently unsaleable and undisposable

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/animal-enterprises.ts#fishLotConsumptionBlock` (1566-1570), `#sellFish` (1606-1610), `#harvestFishPond` (1356-1366, 1403-1461), `#careForFishPond` (1469-1479).
- Why: any fish lot graded `C` aborts the sale with `UNSOUND_LOT` and `enablingTool: 'manage_fish_pond'` (`1566-1570`, applied per lot at `1608-1610`). After harvest the pond has no fingerlings, so `manage_fish_pond` returns `POND_NOT_STOCKED` (`1477-1479`) and cannot change a grade already stamped on the lot. Early harvest (growth < 60 days) or harvest at health < 70 stamps `C` (`1356-1366`), so the advertised "early harvest grades lower" path creates inventory no outlet accepts - `sell_fish` is the sole fish outlet (`crop-animal-expansion.ts:666-667`) and there is no generic inventory-disposal tool. A C lot also aborts the FIFO loop before healthy pounds when reached first (`1606-1610`), so lot order decides whether a healthy sale succeeds.
- Exact fix: either refuse harvest when the resulting grade would be `C` (with an enabling hint to care for the pond first), or add a lawful disposal/downgrade outlet for C fish and make the sale loop skip blocked lots instead of aborting when healthy pounds can satisfy the request. Do not point at `manage_fish_pond` for an already-harvested lot.
- Positive regression: an early harvest that would grade C is refused before the pond is cleared, or the C lot can be disposed of at a posted cost; a sale of healthy pounds succeeds while a C lot is present.
- Negative regression: A/B lots still price and sell exactly as before, and C fish never enters the food-sale path.

## NEW-02 (Medium) - Harvested ponds keep stale stocking coordinates, so a fresh cycle can be stocked out of season

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/animal-enterprises.ts#harvestFishPond` (1406-1429), `#pondActionInSeason` (453-463), `#stockFishPond` (1232-1241), `#fishPondStatus` (395-400).
- Why: harvest's destructure clears fingerlings, growth, health and the care/water/disease fields but not `stockedYearIndex`/`stockedDay` (`1406-1429`). `pondActionInSeason` treats a pond whose `stockedYearIndex` is an earlier year as a legal carry-over before day 60 (`457-462`), and `stockFishPond` consults it after the `ALREADY_STOCKED` check (`1232-1241`). A pond harvested in year N and restocked in January of N+1 therefore passes the season gate even though the published window is days 60-330 (`lifecycle-chains.ts:318-322`). The stale coordinates also make `fishPondStatus.daysGrowing` grow for an empty pond (`395-400`).
- Exact fix: clear `stockedYearIndex`/`stockedDay` (and the matured fields) in the harvest destructure, or apply the carry-over exception only when the pond still has fingerlings.
- Positive regression: after harvest, `stock_fish_pond` in January returns `OUT_OF_SEASON`, while a genuinely still-stocked pond can still be harvested before day 60.
- Negative regression: restocking inside days 60-330 works unchanged.

## NEW-03 (Low) - Night pond notices name unregistered tools

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` (1060, 1066).
- Why: `POND_OXYGEN_ALERT` tells the agent to "aerate (aerate_fish_pond)" and `POND_DISEASE_ALERT` to "treat (treat_fish_pond)", but neither tool exists; the registered action is `manage_fish_pond` with `action=aerate|treat` (`crop-animal-expansion.ts:742-747, 757-776`). The observation alerts use the correct form (`observe-alerts.ts:1838-1856`).
- Exact fix: name `manage_fish_pond action=aerate` / `action=treat` in the notice text (or omit the tool name and let `noticeEnablingTool` supply it).
- Positive regression: the notice text names a tool that exists in `TOOL_REGISTRY`.
- Negative regression: notice codes and trigger thresholds are unchanged.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| F14-04 | Confirmed (source-verified; prompt lien-guard note stale) |
| F14-07 | Corrected: Medium -> Low (latent guard, no current producer) |
| F14-08 | Confirmed (source-verified) |
| NEW-01 | New (Medium) |
| NEW-02 | New (Medium) |
| NEW-03 | New (Low) |

Counts: confirmed 2, corrected 1, invalidated 0, new 3.

Fix assessments: F14-04 valid as written; F14-07 valid as written; F14-08 valid as written; NEW-01/NEW-02/NEW-03 carry their own fixes above.
