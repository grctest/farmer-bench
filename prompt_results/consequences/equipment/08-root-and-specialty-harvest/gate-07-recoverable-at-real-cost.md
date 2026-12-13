# Gate 7 - Recoverable at real cost

Re-cut, re-lift, cure, cool, sort/cull, repair, custom hire and replacement are
reachable, bounded and charged once without free full-value restoration.

## Verified recovery paths (source-verified)

- **Clamp protection:** `protect_clamp` charges 1,200 cents once, adds at most
  +0.1 storability to the 0.95 cap and is idempotent (`PRECONDITION_FAILED`
  when already protected) (`storage.ts:279-370`).
- **Frost re-clamp:** the frost notice recommends re-clamp or sell; `protect_clamp`
  sets the protected flag that stops further exposure (`crop-quality.ts:505-514`,
  `:498`).
- **Repair:** `repair_machine` posts the engine quote, sets downtime and resumes
  paused orders; shop jobs apply the same `repairMachine` gain after downtime
  (`machinery.ts`, `shop.ts#completeRepairJob`).
- **Custom hire:** `quoteCustomHireReplacement`/`customHireWindowAvailable`
  price replacement cover at 8,500 cents/day for up to 14 days.
- **Flower cull/disposal:** `sell_direct` cull channel, paid `disposeFlowerLot`
  at 25 cents/bunch, and `flower_cull` channel at a negative premium.
- **Post-harvest grading:** wash/pack lines can trim loss and upgrade grade within
  daily capacity (`postharvest.ts#processHarvestLot`).

## Recovery gaps

- `store_root_crop` grants `protected` for free, so the paid protection is
  dominated and recovery cost can be bypassed (F1).
- A flower lot harvested without cooler linkage cannot recover by
  `hold_flowers` capacity semantics - `hold_flowers` reserves capacity but the
  decay mode already applied to the unlinked lot cannot be distinguished
  (F3).
- No cure action exists, so a low-storability lot cannot be cured
  (`curingDays` is display-only) (F9).

## Verdict

Recovery exists and is priced for protection, repair, hire, cull and grading;
two recovery paths are dominated or absent.
