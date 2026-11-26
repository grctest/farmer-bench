# Findings and fixes — manure stockpile

All findings source-verified; fixes are proposals only. No source file modified.

## F-02 [Critical] Manure lot sale pays cash twice

- Evidence: `engine/manure-storage.ts#haulManure:525-567` credits cash at sale and mints a lot valued at revenue; `tools/registry/manure.ts#sellBulkLot:104-116` posts a second uncosted `cash` credit.
- Fix: post `valueRemoved` to inventory cost of sales in `sellBulkLot`, or mark lots `saleSettled` and return registered `ALREADY_SETTLED` on reuse.
- Positive regression: haul-sell + one lot sale yields one net cash credit.
- Negative regression: second lot sale returns `ALREADY_SETTLED`, cash unchanged.

## F-03 [High] Application double-debits facility mass

- Evidence: `manure.ts#applyManure:612` calls `drawManureFromStorage`; `manure-storage.ts#appliedTodayKg:346-359` + `:377` debit the same records again at Night.
- Fix: single drawdown owner (remove synchronous call or stop re-debiting flagged records).
- Positive regression: 1,000 kg application reduces total `levelKg` by exactly 1,000 kg plus that night's generation.
- Negative regression: zero-generation double application cannot produce negative level.

## F-01 [High] No stockpile-specific compliance binding

- Evidence: `registerManureFacility` (`manure-storage.ts:233-280`) writes only the storage seam; `manureManagementStatus` (`manure-management.ts:73-114`) and `WASTE_DUTY_REGULATIONS` (`waste-system.ts:439-491`) contain no stockpile entry; grep finds no tool keyed to stockpile.
- Fix: add a facility-bound compliance record (setback class, freeboard, collection cadence) written at registration and read by the gate/sweep.
- Positive regression: registering a stockpile publishes its compliance due dates and setback class.
- Negative regression: unregistered spreading returns `PREREQUISITE` with the enabling registration tool.

## F-04 [Medium] Winter/setback rules are advisory and caller-overridable

- Evidence: `manure.ts:397-540` never blocks; `emergencyDnrVariance`, `waterClass`, mitigation flags from args (`manure.ts:302-362`, `:417-427`).
- Fix: state-issued variance and field-derived class/mitigation; echo ignored caller values.
- Positive regression: recorded variance lifts the efficacy cut.
- Negative regression: bare boolean variance is ignored and violation persists.

## F-09 [Medium] Penalty notices have no enabling tool

- Evidence: `manure-storage.ts#manureAlerts:717-754` fill/cured only; `observe-alerts.ts#NOTICE_TOOL_BY_CODE:1989-2080` lacks the manure/waste penalty codes.
- Fix: surface fines/dues in `buildObservation` and map notice codes to enabling tools.
- Positive regression: overflow observation shows fine and `manage_manure action:haul`.
- Negative regression: no false overdue alert before overflow.

## F-11 [Medium] No-caller helpers documented as live

- Evidence: `manureReconciliation` (`manure-storage.ts:297-316`) no callers; `manureStorageSafe` (`waste-system.ts:266-282`) re-export only; `mmpCadenceView`/`mmpOverduePenaltyCents` (`manure-storage.ts:773-854`) mutually recursive only.
- Fix: wire into status/observation or remove.
- Positive regression: status publishes herd/storage/fill and overdue penalty.
- Negative regression: forged last-herd snapshot cannot manufacture fill credit.

## F-07 [Medium] Registration expensed, not capitalized

- Evidence: `manure-storage.ts:261-267` debits `storage`; `scoring.ts#navCore:722-743` has no manure bucket.
- Fix: add a capacity-cost NAV bucket with condition wear.
- Positive regression: registration leaves NAV approximately unchanged.
- Negative regression: unregistered run has zero facility bucket.

## F-08 [Medium] Haul cap never resets

- Evidence: `manure-storage.ts:439-450` retains `hauls`; `MAX_MANURE_HAULS = 24` at `:55`, `:500-502`.
- Fix: year-boundary pruning or per-year cap.
- Positive regression: season two can haul after 24 season-one hauls.
- Negative regression: 25th haul in one season returns `RECORD_CAP_EXCEEDED`.

## F-12 [Medium] Finished compost bypasses gates and fixes species

- Evidence: `manure-storage.ts#applyFinishedCompost:664-714` uses `speciesId:'beef_cow_calf'` and no setback/winter check.
- Fix: carry feedstock species and call the shared gate helper.
- Positive regression: dairy compost uses dairy profile and respects winter window.
- Negative regression: setback breach cuts efficacy and records violation.

## F-16 [Low] Scouting exposes no stockpile

- Evidence: `tools/registry/field-work.ts#scout_field:403`, `tools/registry/wildlife.ts#scout_wildlife:28` do not read `manureStorage`.
- Fix: add facility data to scouting or document status as sole read.
- Positive regression: scouting near a stockpile reports fill.
- Negative regression: absent facility returns empty data.

## F-10 [Low] Duplicate cap literals, no mass-balance invariant

- Evidence: `state/invariants-extra.ts#assertManureStorageState:1067-1099` hardcodes 12/12/24 and skips feedstock-vs-facility mass.
- Fix: import constants, add bounded reconciliation.
- Positive regression: legal windrow passes.
- Negative regression: oversized windrow fails before persistence.
