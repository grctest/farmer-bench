# Findings and fixes — field history and rotation memory

Ranking: Critical 0, High 0, Medium 1, Low 1. Every finding is **source-verified** against current `src/`; none is runtime-probed. No source, test, catalog, config or `lat.md/` file was modified.

## Open findings

### F-04 — Per-zone rotation memory is mirrored only at zone creation; harvest never refreshes `field.zoneHistories` [Medium]

- **Evidence (source-verified):** `withFieldZoneHistories` (`field-history.ts:529-551`) is called by `field-zones.ts#commitZonePlan` (`:504-512`) using `zoneHistoryContributionsFromZones(field.zones)` — i.e. from the *old* zones at zone creation/commit, not at harvest. The live harvest path `crop-zone-commit.ts#applyZoneDECommit` (`:375-388`) destructures only `{ zones: harvested, lot }` from `harvestZone`, discarding its `zoneHistoryContributions` export (`crop-zones.ts:1084`). `writeZones` (`crop-zone-commit.ts:131-160`) merges `zone.priorCropHistory` into `field.fieldHistory` via `mergePriorCropHistoriesToField` (`:150`) but never writes `field.zoneHistories`. `zonedRotationPenaltyFactor` (`field-history.ts:474-497`, live at `agronomy.ts:1507-1511`) reads `field.zoneHistories` via `rotationPenaltyForFieldZone` (`:452-468`), which returns a 1.0 penalty for an empty series on zoned fields. So the per-zone penalty advertised by `lat.md/land-water.md:53` is inert after a harvest. Field-level `refinedRotationQualityFactor(field.fieldHistory, …)` (`agronomy.ts:1503-1506`) IS live.
- **Exact fix:** In `crop-zone-commit.ts#applyZoneDECommit` harvest branch, call `withFieldZoneHistories(next, harvestedZoneContributions)` (using the `zoneHistoryContributions` already returned by `harvestZone`) before `writeZones`, so `field.zoneHistories` is the single live per-zone store; alternatively make `zonedRotationPenaltyFactor` read `zone.priorCropHistory` directly.
- **Symbol targets:** `engine/crop-zone-commit.ts#applyZoneDECommit`/`#writeZones`; `engine/crop-zones.ts#harvestZone`; `engine/field-history.ts#withFieldZoneHistories`/`#zonedRotationPenaltyFactor`; `engine/agronomy.ts#managementQuality`.
- **Positive regression scenario:** A legume predecessor in one zone changes that zone's next stand quality by the published factor and persists into the next season.
- **Negative regression scenario:** Repeated corn in one zone leaves `zonedRotationPenaltyFactor` at 1 while field-level repeated corn still lowers quality — the asymmetry is the regression signal.

### F-06 — Per-zone series lack invariant/dedup coverage; dedicated dedup helpers remain unwired [Low]

- **Evidence (source-verified):** `field-history.ts#withFieldAndZoneHistory` (`:344`), `#withFieldAndZoneHistoryOncePerCropYear` (`:380`), `#withFieldHistoryOncePerCropYear` (`:55`), `#withZonedHistory` (`:218`) and `crop-zones.ts#rotationPenaltyForZone` (`:1109`) have no production callers outside their defining modules. `engine/state/invariants.ts#assertStateInvariants` calls `assertHistoryAndGradedLots` (`invariants.ts:132`; body `invariants-extra.ts:1910-1938`) which checks only `field.fieldHistory`: cap ≤ 4, unique `yearIndex`, valid crop id / safe integer year / non-negative yield. It does **not** check `field.zoneHistories` or `zone.priorCropHistory` for cap, order or duplicates. Per-zone history is written inline as `zone.priorCropHistory` by `appendZoneHistory` (`crop-zones.ts:1089-1106`) and bounded with `.slice(-4)`, and `mergePriorCropHistoriesToField` deduplicates on `(cropId, yearIndex)`, so corruption is limited but unverified by invariants.
- **Exact fix:** Extend `assertHistoryAndGradedLots` to validate each `field.zoneHistories[zoneId]` and each `zone.priorCropHistory` series (cap 4, ascending years, no duplicate `(cropId, yearIndex)`); wire or remove the unused dedup helpers so docs and source agree.
- **Symbol targets:** `engine/state/invariants-extra.ts#assertHistoryAndGradedLots`; `engine/state/invariants.ts#assertStateInvariants`; `engine/field-history.ts#withFieldAndZoneHistoryOncePerCropYear`/`#withFieldHistoryOncePerCropYear`/`#withZonedHistory`; `engine/crop-zones.ts#rotationPenaltyForZone`.
- **Positive regression scenario:** A zone harvest in year 2 writes one bounded entry into `field.zoneHistories[zoneId]`; a fifth season drops the oldest; a replayed harvest is refused by the invariant.
- **Negative regression scenario:** A forged duplicate or out-of-order per-zone entry passes into state and `assertStateInvariants` throws with a specific code.

## Now-fixed items (dated findings resolved by current source)

- **FIXED — Formerly dead land helpers are live.** `drainageAssessmentCents`/`practicePremiumCentsPerAcre`/`seedProductionContractCents` are read at `tools/registry/observability.ts:552-560`; `cropShareSettlementCents` at `tools/registry/leases.ts:1383`; `leaseEarlyTerminationCents`/`leaseImprovementCompensationCents` at `:1598/:1612` (**source-verified**).
- **FIXED — Lease notice/renewal/renegotiation chain is live.** `request_rent_renegotiation` (`land-auctions.ts:582`), `expireRentRenegotiations` (`financial-lifecycle.ts:343`), `settleDueCropShare`/`renewLeasesOnNoticeDay` (`finance/lending-night.ts:128-129`), `leaseNoticeRequiredDay`/`missedNoticeRecurrenceDay` (`lease-engine.ts:1197/1244`); `LEASE_NOTICE_DAY=185`, `LEASE_INSTALLMENT_DAYS=[1,215]` (**source-verified**).
- **FIXED — Field status and auction reads expose soil class / features / history.** `observability.ts:535-606,975` (**source-verified**).
- **FIXED — Zoned fields reach NAV.** `scoring.ts:1103` calls `realism/zone-nav.ts#zoneCropValues`; `zoneBriefingAlerts` is live at `observe-views.ts:2655` (**source-verified**).
- **FIXED — Field-history invariant is live.** `assertHistoryAndGradedLots` rejects cap/duplicate-year violations (`invariants.ts:132`) (**source-verified**).
- **PARTIAL — Per-zone mirror exists.** `withFieldZoneHistories` is called at zone creation (`field-zones.ts:504`), partially resolving the older "never mirrored" claim; harvest refresh remains open (F-04).

No runtime path was probed; all classifications above are **source-verified** or, where noted, **historical** from dated packs.
