# Findings and fixes - prevented planting indemnity

Severity counts: **High 1 / Medium 3 / Low 2**. Source-verified from the current tree; no
dispatcher probe was run (`--seed 1` intended, not executed), so no runtime ledger delta is
claimed.

Defect classes ranked separately: mint defect, inert gate, dead/missing driver,
notice-only gate, silent default, caller-supplied authority.

---

## F69-01 - High - Dead end: any planted acre of the crop blocks the whole prevented-planting claim

`preventedPlantingAcresBlock` (`src/farmbench/engine/insurance-engine.ts:655-678`) sums
stand acres over **all** fields whose `cropStand.cropId` equals the crop and harvested
acres over the whole harvest log, returning a block when either is non-zero. It is called
at filing (`src/farmbench/tools/registry/insurance.ts:810-827`, returns `INVALID_ACRES`)
and at settlement (`insurance-engine.ts:728-742`, drops the item). A farm with any corn
stand anywhere therefore cannot collect a prevented-planting indemnity on unplanted corn
acres - the normal diversified case. The policy's `fields` and the claimed acreage are not
consulted.

Fix: scope the check to the policy's fields (or the claimed acreage pool), or net the
already-planted acres out of the eligible acreage instead of disqualifying the claim.

---

## F69-02 - Medium - Misreported APH: status always shows an empty history and the profile source

`get_insurance_status` hard-codes `aphHistory: []` and `aphSource: 'rma_profile'` for a
calibrated crop, with the note "no multi-year production history is modeled"
(`src/farmbench/tools/registry/observe.ts:1279-1287`). Enrollment actually derives APH
from `harvestYieldsBefore` when 4+ years exist
(`src/farmbench/tools/registry/insurance.ts:364-374`). The observation contradicts the
implementation, so an agent cannot see the history behind its guarantee.

Fix: return the real `harvestYieldsBefore` series and set `aphSource` from how the policy
APH was derived; delete the stale note.

---

## F69-03 - Medium - Unwired backfill: 1-3 years of APH history are discarded

`insurance.ts:369-374` only calls `aphYieldFromHistory` when `historyYields.length >= 4`;
otherwise it uses the catalog `profile.aphBuPerAcre`. The helper's short-history backfill
(`insurance-engine.ts:464-467`) therefore has no live caller, and real yields are ignored
for the first three years.

Fix: always call the helper and let it backfill.

---

## F69-04 - Medium - Dead duplicate premium authority: `insurancePremium` has zero callers

`src/farmbench/engine/insurance.ts#insurancePremium` (:22-41) computes a liability-based
premium from `INSURANCE_RATES`. The live enroll path uses
`rmaInsurancePremiumCents` (`insurance-engine.ts:352-361`) instead. Two premium formulas
for one policy mean one will drift; the prompt names `insurancePremium` as the expected
authority.

Fix: delete it or delegate it to the RMA premium function.

---

## F69-05 - Low - APH backfill can be inflated by the latest year or a caller replacement

`aphYieldFromHistory` fills missing years with `replacementYield ?? recent[recent.length -
1]` (`insurance-engine.ts:464-467`). A caller can pass an arbitrary replacement yield, and
a short history whose latest year was the best year backfills upward. The live path does
not hit this branch today (F69-03), but the helper is exported.

Fix: backfill with the mean of the available years and cap the replacement at that mean.

---

## F69-06 - Low - Exact-day settlement strands an item if the Night pass is missed

`settleDuePreventedPlanting` selects items with `item.dueDay === clock.day`
(`insurance-engine.ts:685-691`); there is no overdue catch-up. A skipped Night (rollback,
save/load, or a day advanced without the pass) leaves the indemnity scheduled forever.

Fix: settle items whose due day is on or before the current day.

---

## What already works (not findings)

- APH averages the most recent up-to-10 years with 4+ years of history
  (`insurance-engine.ts:436-474`), and a caller `aph` is echoed as ignored
  (`insurance.ts:344-349`).
- The subsidy comes from the published rate table, not the caller
  (`insurance.ts:318-349`), and `insuranceSubsidyCents` is live at the Night premium
  (`finance/insurance-night.ts:75`; `finance/obligations-night.ts:164`).
- Per-policy/event/year dedupe plus acreage pools
  (`insurance-engine.ts:547-645`; `insurance.ts:842-892`).
- One balanced Night posting with a persisted paid marker
  (`insurance-engine.ts:681-827`; `finance/lending-night.ts:116`).
