# Findings and fixes — compost windrow

All findings source-verified; fixes are proposals only. No source file modified.

## F-12 [High] Finished-compost application bypasses setback/winter gates and hardcodes species

- Evidence: `engine/manure-storage.ts#applyFinishedCompost:664-714` calls only `applySoilAmendment` and `calculateManureNutrients({speciesId:'beef_cow_calf',…})`; it never calls `manureSetbackCheck` or `manureWinterSpreadAssessment`, unlike `tools/registry/manure.ts#applyManure:397-540`.
- Fix: record the feedstock species on `CompostWindrowRecord` at `buildCompostPile` and route `applyFinishedCompost` through the shared gate/efficacy helper used by `apply_manure`.
- Positive regression: dairy-feedstock compost yields the dairy profile and a winter/setback breach cuts efficacy and records a violation.
- Negative regression: a setback-breach field cannot receive full-efficacy compost without a violation record.

## F-06 [High] No windrow identity in the published tables and no turn/cure labour

- Evidence: `MANURE_STORAGE_KINDS` (`manure-storage.ts:40-44`) has only pit/lagoon/stockpile; `MANURE_PROFILE_BANDS` (`manure-application.ts:37-66`) has four species profiles; `WASTE_DUTY_REGULATIONS` (`waste-system.ts:439-491`) has 11 duties; `buildCompostPile` and `turnCompost` return `costCents:0` (`manure-storage.ts:621,659`).
- Fix: add a compost process profile with turn/cure labour costs and an explicit windrow kind or process table; price turns through the labour system.
- Positive regression: turning three times debits a published labour amount and records operator minutes.
- Negative regression: an agent with no available labour cannot turn for free.

## F-02 [Critical] Manure lot resale double-credits cash

- Evidence: `manure-storage.ts#haulManure:525-567` pays at sale and mints a lot; `tools/registry/manure.ts#sellBulkLot:104-116` credits cash again without cost basis.
- Fix: post inventory cost of sales or mark lots `saleSettled` and reject resale with a registered code.
- Positive regression: one sale pays once.
- Negative regression: a second sale returns `ALREADY_SETTLED` with unchanged cash.

## F-09 [Medium] No turn-due/cure-due alert and no enabling tool on cured alert

- Evidence: `manureAlerts` (`manure-storage.ts:717-754`) emits only full/cured; `observe-alerts.ts#NOTICE_TOOL_BY_CODE:1989-2080` and `salesAlertEnablingTool:2095-2116` have no `manure:` mapping.
- Fix: add turn/cure due alerts with `enablingTool:'manage_manure'` and map manure notice codes.
- Positive regression: on day 7 after building, an alert names `manage_manure action:turn`.
- Negative regression: a cured windrow does not emit a false turn-due alert.

## F-11 [Medium] No-caller helpers documented as part of the loop

- Evidence: `manure-storage.ts#manureReconciliation:297-316` has no callers; `waste-system.ts#manureStorageSafe:266-282` is re-exported only (`public/engine.ts:622`).
- Fix: expose reconciliation in `manage_manure action:status` and use the safety helper in the spread gate, or delete the dead code.
- Positive regression: status discloses herd/storage/fill.
- Negative regression: forged snapshot values cannot fabricate fill.

## F-07 [Medium] Windrow value absent from NAV

- Evidence: `scoring.ts#navCore:722-743` and `FORCED_LIQUIDATION_HAIRCUTS` contain no manure/compost bucket.
- Fix: add a compost-in-process bucket valued from feedstock and cure state.
- Positive regression: a cured windrow contributes a bounded NAV value.
- Negative regression: an empty storage seam contributes zero.

## F-08 [Medium] Windrow and haul caps never reset across years

- Evidence: `manure-storage.ts:439-450` retains windrows/hauls; caps 12/24 at `:53-55`.
- Fix: year-boundary pruning of finished haul records and reaping of abandoned windrows.
- Positive regression: season two can build new windrows after 12 in season one.
- Negative regression: a 13th simultaneous windrow still returns `RECORD_CAP_EXCEEDED`.

## F-18 [Low] Compost mass shrink is not accounted

- Evidence: `manure-storage.ts:682` uses `feedstockKg × 0.55` for nutrients but `:703-705` removes the whole windrow; no shrink record.
- Fix: persist `finishedKg`/`lostKg` on the windrow and reconcile at application.
- Positive regression: 10,000 kg feedstock yields 5,500 kg finished mass with 4,500 kg documented loss.
- Negative regression: nutrient math cannot claim more finished mass than recorded.

## F-10 [Low] Invariant caps duplicated, no feedstock-mass check

- Evidence: `state/invariants-extra.ts#assertManureStorageState:1067-1099` hardcodes 12/12/24 and never checks windrow feedstock against host facility level.
- Fix: import constants and add mass reconciliation.
- Positive regression: legal windrow passes.
- Negative regression: forged oversized windrow fails before persistence.

## F-16 [Low] No scouting exposure of windrows

- Evidence: `scout_field` (`field-work.ts:403`) and `scout_wildlife` (`wildlife.ts:28`) do not read `manureStorage`.
- Fix: add windrow readiness to scouting or document status as sole read.
- Positive regression: scouting near a windrow reports cure state.
- Negative regression: no windrow returns empty data.
