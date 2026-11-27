# Findings and fixes — waste duty

All findings source-verified; fixes are proposals only. No source file modified.

## F-14 [High] Priced duty costs and notice-to-comply fine have no live callers

- Evidence: `waste-system.ts#wasteDutyCostCents:126-132`, `#wasteDutyTotalCents:293-295`, `#noticeFineCents:248-258`, `#noticeToComplyDeadline:233-236`, `#noticeToComplyPassed:239-245` appear only at definitions and public re-exports (`public/engine.ts:643-645,899-900`); grep of `engine`/`tools` finds no production caller.
- Fix: charge `wasteDutyCostCents(kind)` when `collect_waste`/`contain_spill`/`perform_animal_care action:dispose` settle, and call `noticeFineCents` from `advanceWasteNightTick` for an overdue regulator notice.
- Positive regression: disposing dead stock debits the published 22,000¢ duty cost once and posts a balanced ledger entry.
- Negative regression: a notice inside 14 days produces no fine; a repeated notice day does not double-charge.

## F-13 [Medium] Collection due readout is caller-controlled

- Evidence: `tools/registry/operations.ts:71-96` takes `collectionDay` from args while `waste-system.ts#advanceWasteNightTick:315-345` derives the due day from `lastCollectionDay + WASTE_COLLECTION_INTERVAL_DAYS`; `collect_waste:136-150` trusts `collected:true`.
- Fix: derive `collectionDay` from `waste.lastCollectionDay + 7` (or a scheduled array via `nextCollectionDay`), ignore the caller value and echo `ignoredArgs`.
- Positive regression: status reports the same due day the Night sweep penalizes.
- Negative regression: a forged `collectionDay` cannot make an overdue collection appear current.

## F-17 [Medium] Pollution rider never active in the live path

- Evidence: `waste-system.ts#pollutionLiabilityCents:543-557` needs `riderActive:true`; `wasteInspectionOutcome:603` defaults it false; `automation.ts#advanceWasteInspectionNight:262-268` never supplies it; `POLLUTION_RIDER_DEFAULT_CAP_CENTS = 0` at `:535`.
- Fix: read rider state from the insurance seam and pass `riderActive`/`riderCapCents` into the inspection outcome.
- Positive regression: an active rider reduces the posted liability by its cap.
- Negative regression: with no rider the farm pays the full spill penalty.

## F-09 [Medium] Penalty notices have no enabling tool

- Evidence: `observe-alerts.ts#NOTICE_TOOL_BY_CODE:1989-2080` has no `COLLECTION_MISSED`, `SPILL_PENALTY`, `COMMUNITY_COMPLAINT` or `INSPECTION_FINE` entry; `waste-system.ts:323-410` emits plain messages.
- Fix: map those codes to `collect_waste`, `contain_spill` and `get_spill_status`, and expose collection due/fines in `buildObservation`.
- Positive regression: a missed-collection notice names `collect_waste`.
- Negative regression: no false collection alert before day+7.

## F-02 [Critical] Manure lot resale double-credits cash

- Evidence: `manure-storage.ts#haulManure:525-567` pays and mints a lot; `tools/registry/manure.ts#sellBulkLot:104-116` credits cash again without cost basis.
- Fix: post inventory cost of sales or mark lots `saleSettled` and reject reuse with a registered code.
- Positive regression: one sale pays once.
- Negative regression: a second sale returns `ALREADY_SETTLED`, cash unchanged.

## F-03 [High] Application double-debits storage mass

- Evidence: `manure.ts#applyManure:612` plus `manure-storage.ts#appliedTodayKg:346-359` and `:377`.
- Fix: a single drawdown owner.
- Positive regression: 1,000 kg application reduces total facility level by 1,000.
- Negative regression: zero-generation double application never yields negative level.

## F-07 [Medium] Waste compliance absent from NAV

- Evidence: `automation.ts:269-280` and `waste-system.ts:357-383` post fines; `scoring.ts#navCore:722-743` has no waste bucket or compliance liability.
- Fix: add a compliance-liability bucket for unpaid noticed fines and remove it on payment.
- Positive regression: an unpaid fine appears once as NAV liability.
- Negative regression: a paid fine does not linger.

## F-11 [Medium] Storage-safety and reconciliation helpers uncalled

- Evidence: `waste-system.ts#manureStorageSafe:266-282` only re-exported (`public/engine.ts:622`); `manure-storage.ts#manureReconciliation:297-316` no callers.
- Fix: wire into the waste/spread gate and status, or remove.
- Positive regression: status publishes fill/freeboard from state.
- Negative regression: forged levels cannot fabricate a safe freeboard.

## F-16 [Low] Scouting excludes waste standing

- Evidence: `scout_field` (`field-work.ts:403`) and `scout_wildlife` (`wildlife.ts:28`) do not read `extendedSystems.waste`.
- Fix: add waste due/spill summary to scouting or document `get_waste_status` as sole read.
- Positive regression: scouting reports collection due and open spills.
- Negative regression: absent waste seam returns empty data.
