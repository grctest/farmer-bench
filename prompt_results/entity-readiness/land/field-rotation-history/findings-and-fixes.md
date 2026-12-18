# Findings and fixes — field history and rotation memory

Re-derived from current source at commit `4c62961e3`. All findings are **source-verified**; no dispatcher probe was run, so no finding claims runtime success. Severity ranking: Critical / High / Medium / Low as defined in the prompt.

| ID | Severity | Evidence class | One-line |
|---|---|---|---|
| FH-A | High | source-verified | Rotation penalty applied twice on zoned fields |
| FH-C | Medium | source-verified | Per-zone crop history persisted but not observable |
| FH-B | Low | source-verified | No field/zone merged-series invariant |
| FH-D | Low | source-verified | Named zoned harvest writers have no live caller |
| FH-E | Low | source-verified | Zoned planting preview drops legume quality credit |

No Critical findings: the core store, write guards and settlement path are live and I found no state-corruption or money-mint path in this entity.

---

## FH-A — High [source-verified] — consecutive-crop/rotation penalty is applied twice on zoned fields

**Where.** `src/farmbench/engine/agronomy.ts:2035-2053`, specifically the `managementQuality` expression at lines 2038-2046:

```
refinedRotationQualityFactor(field.fieldHistory, field.cropStand.cropId)
  * zonedRotationPenaltyFactor(field, field.cropStand.cropId, context.completedClock.yearIndex)
  * (alfalfa stand-age factor ...)
```

**Why.** `refinedRotationQualityFactor` (`crop-quality.ts:643-678`) already encodes the consecutive-crop penalty (0.86 floor), root-crop repeats (0.96), +2% legume-predecessor credit, pathogen pressure (0.08) and weed pressure (0.04), clamped to 0.72-1.05. `zonedRotationPenaltyFactor` (`field-history.ts:538-561`) is an acre-weighted read of the same history's `rotationAcceptance` penalty (0.12 interval + 0.04/yr consecutive capped 0.15, floor 0.7). On a realism field `field.fieldHistory` **is** the merge of `field.zoneHistories` (set by `withFieldZoneHistories`, `field-history.ts:620`), so both factors read the same series and the same consecutive-crop condition is charged twice. Concretely, one-year corn-on-corn on a zoned field yields `~0.97 × 0.96 = ~0.93` in settled `managementQuality`, while the agent-facing `plantingRotationQuality` (`field-history.ts:638-657`) publishes only `0.96`. Neither published floor (0.7 for `rotationAcceptance`, 0.72 for the refined factor) bounds the product: `rotationAcceptance`'s real minimum is `1 - (0.12 + 0.15) = 0.73`, so the product can fall to roughly `0.73 × 0.72 ≈ 0.53`, well below either single-factor floor. A competing authority exists elsewhere: `spatial/grid-tick.ts:978-983` uses only `refinedRotationQualityFactor`, confirming one-factor intent.

**Fix.** In `src/farmbench/engine/agronomy.ts`, replace the two multiplications with exactly one rotation authority: call a single helper (e.g. `plantingRotationQuality(field, cropId, yearIndex)` from `field-history.ts`) which already selects the zoned acre-weighted factor when zones exist and the legacy field-level factor otherwise; keep the alfalfa stand-age factor as the only additional multiplier. Alternatively, have `refinedRotationQualityFactor` delegate to the zoned factor when zones are present, but do not multiply both.

**Positive regression.** A zoned field with a one-year corn interval settles a stand whose `managementQuality` rotation component equals the `plantingRotationQuality` value published to the agent (single application, 0.96 for one consecutive corn year).

**Negative regression.** A true monoculture still receives the maximum published penalty and a legume predecessor still receives its +2% credit exactly once; a zone-less `standard` field's quality stays bit-identical (both factors already return 1 / refined-only on zone-less fields after the fix).

---

## FH-C — Medium [source-verified] — per-zone crop history is persisted and consequential but not observable

**Where.** `src/farmbench/engine/field-history.ts#withFieldZoneHistories` writes `field.zoneHistories` and `zonedRotationPenaltyFactor` reads it. The two observation surfaces named by the prompt do not disclose it:
- `src/farmbench/engine/realism/zone-observation.ts:45-69#zoneBriefingAlerts` delegates to `buildZoneAlerts` (`src/farmbench/engine/zone-observability.ts:559-617`), whose only alert types are `ZONE_COMPLETE`, `ZONE_STRESS_ALERT`, `PEN_HEALTH_ALERT`, `WITHDRAWAL_ACTIVE`, `FLOWER_CUT_STATUS` — none reads `zoneHistories`, `priorCropHistory` or a rotation penalty.
- `src/farmbench/tools/registry/observability.ts:1224-1387#get_zone_detail` returns soil/stand/prescription/progress/grid/sensor fields, not zone history.
- `get_field_status` (`observability.ts:1115-1121`) publishes only the **merged** `fieldHistory` (last four seasons), not the per-zone series.

**Why.** On a realism field the acre-weighted penalty can be driven by one zone's monoculture while other zones are clean, but the agent can only see the merged field series and a generic `rotationPathogenPressure` (`observability.ts:689-695`). The prompt requires zone histories to be "observable through `realism/zone-observation.ts#zoneBriefingAlerts` under `realism_v1`"; the symbol is live but the disclosure is not. This is hidden state / material agent friction: the agent cannot identify which zone to rotate, and cannot verify the credit it plans for.

**Fix.** Add a per-zone history block to `get_zone_detail` (in `src/farmbench/tools/registry/observability.ts`, within the `data` object at ~line 1339) exposing last-four `zoneHistories[zoneId]` entries plus `rotationPenaltyForFieldZone(field, zoneId, cropId, yearIndex)`; and/or emit a `ZONE_ROTATION_ALERT` from `buildZoneAlerts` (`src/farmbench/engine/zone-observability.ts:559`) with an `enablingTool` of `get_zone_detail`. Keep absent zone keys as a no-op so `standard` observations stay bit-identical.

**Positive regression.** A two-zone `realism_v1` field with corn in Z-01 and soybean in Z-02 shows both zone series and a 0.96 vs 1.0 penalty split in `get_zone_detail`/briefing alerts.

**Negative regression.** A `standard` field with no `zones`/`zoneHistories` produces no zone-history block and identical observation digests.

---

## FH-B — Low [source-verified] — no invariant asserts the merged field series equals the zone merge

**Where.** `src/farmbench/engine/state/invariants-extra.ts:2318-2376#assertHistoryAndGradedLots` (called by `state/invariants.ts:144#assertStateInvariants`). It validates, for each field, the field series (cap 4, safe-integer non-negative ordered years, unique years, non-negative yield) and each zone series (cap 4, ordered, unique `(cropId, yearIndex)`), but never cross-checks `field.fieldHistory` against `mergeFieldZoneHistoriesToField(field.zoneHistories)`.

**Why.** `withFieldZoneHistories` (`field-history.ts:617-621`) refreshes the field merge at write time, but any later out-of-band edit to one side (e.g. a settlement path that writes only `fieldHistory`, or `mergePriorCropHistoriesToField` at `crop-zone-commit.ts:230` which writes only `fieldHistory`) can leave the merged view stale without tripping a sweep. Rotation/quality then reads one view while observation reads another — a durability gap, not a corruption of cash.

**Fix.** In `assertHistoryAndGradedLots` (`src/farmbench/engine/state/invariants-extra.ts`, after the zone-series loop at line 2375), when `(field.zones ?? []).length > 0 && Object.keys(field.zoneHistories ?? {}).length > 0`, assert deep equality of `field.fieldHistory` with `mergeFieldZoneHistoriesToField(field.zoneHistories)` (import from `engine/field-history.ts`), throwing a `TypeError` naming the field id on mismatch. Leave zone-less fields untested so legacy hashes freeze.

**Positive regression.** A zoned harvest that mirrors both series passes the sweep and the merged field series equals the zone merge.

**Negative regression.** A tampered field series (one extra or reordered entry) on a zoned field fails `assertStateInvariants` at the next phase boundary, while a zone-less field with arbitrary `fieldHistory` still passes.

---

## FH-D — Low [source-verified] — named zoned harvest writers have no live caller

**Where.** In `src/farmbench/engine/field-history.ts`, `withZonedHistory` (`:290-316`), `withFieldAndZoneHistory` (`:408-436`) and `withFieldAndZoneHistoryOncePerCropYear` (`:444-468`) are defined but have no production callers: the only intra-file use of `withFieldAndZoneHistory` is from its own once-per wrapper, and that wrapper is likewise uncalled (verified by repository-wide symbol search). `withZonedHistory` has zero callers.

**Why.** The prompt (stage 2) names these as the harvest writers. The actual live writers are different: whole-field harvest uses `withFieldHistory` / `withFieldHistoryOncePerCropYear` (`crop-completion-harvest.ts:391`, `crop-completion.ts:1616`, `crop-operations.ts:1500`); zoned harvest uses `appendZoneHistory` (`crop-zones.ts:1489-1506`) → `zoneHistoryContributionsFromZones` (`:1484`) → `withFieldZoneHistories` via `crop-zone-commit.ts#mirrorHarvestZoneHistories` (`:242-255`, called at `:1120`); zone creation seeds via `field-zones.ts:502-504`. The *effect* (one row per harvest, mirror into `zoneHistories`, bounded to four) is therefore present, but the named helpers are dead. Per the prompt, a helper without a live caller is not an implemented loop; this is localized helper/documentation drift, not a core-loop blocker.

**Fix.** Either route the zoned harvest mirror through `withFieldAndZoneHistoryOncePerCropYear` in `src/farmbench/engine/crop-zone-commit.ts#mirrorHarvestZoneHistories` (replacing the `withFieldZoneHistories` call with an append that retains the once-per-crop-year guard), or delete the three dead helpers and update `lat.md/land-water.md` "Crop history and rotation" plus the prompt's stage-2 citation to name `withFieldZoneHistories` / `appendZoneHistory` as the live writers.

**Positive regression.** A zoned harvest appends exactly one `(cropId, yearIndex, yieldPerAcre)` row to the correct zone series and refreshes the field merge; both old and new helper paths produce identical state.

**Negative regression.** A repeat cut of the same crop-year adds no second row, and a harvest on an unknown zone id degrades to the whole-field path without creating a spurious zone key.

---

## FH-E — Low [source-verified] — zoned planting preview omits the legume-predecessor quality credit

**Where.** `src/farmbench/engine/field-history.ts:638-657#plantingRotationQuality`. The legacy branch returns `rotationAcceptance(...).penaltyFactor * legumePredecessorQualityCredit(field.fieldHistory, cropId)`, but the zoned branch (`zones.length > 0 && zoneHistories non-empty`) returns only `zonedRotationPenaltyFactor(...)`. `legumePredecessorQualityCredit` (`:72-85`) is therefore never applied to zoned fields at planting, even though `refinedRotationQualityFactor` (`crop-quality.ts:667-672`) grants +2% at settlement on those same fields.

**Why.** On a zoned field following soybean/alfalfa/cover_mix, the agent-facing `seedQuality` preview (`registry-work-order-planting.ts:1537/1570` and `:2112/2123`) shows no legume credit, but the stand settles with one. The published number understates the benefit by 2% and is asymmetric with the legacy path. Nitrogen credit itself is live (`crop-zones.ts#legumeNCreditForCrop` at `crop-zone-commit.ts:644`, `crop-completion-harvest.ts:842`), so this is a quality-preview inconsistency, not a missing N mechanism.

**Fix.** In the zoned branch of `plantingRotationQuality` (`src/farmbench/engine/field-history.ts:643-648`), multiply the returned `zonedRotationPenaltyFactor` by `legumePredecessorQualityCredit(field.fieldHistory, cropId)` (clamp to a sensible ceiling if needed), so the planting preview matches the settled `refinedRotationQualityFactor` legume credit.

**Positive regression.** A zoned corn field after soybean shows the same +2% quality factor in `get_field_status`/planting preview and in settled stand quality.

**Negative regression.** An ineligible successor (canola, per `rotationQualityCreditEligibleSuccessor`) and a non-legume predecessor get no credit; zone-less fields remain unchanged.

---

## Resolved since prior audit (re-verified, not re-reported)

The prompt notes several items resolved after earlier audits. I re-checked each against current source and **do not** report them as open:

- **F-04 / zoned harvest mirrors `field.zoneHistories`** — resolved: `crop-zone-commit.ts#mirrorHarvestZoneHistories` (`:242-255`, called `:1120`) calls `withFieldZoneHistories`, which writes `zoneHistories` and refreshes `fieldHistory` (`field-history.ts:617-621`).
- **F-06 / invariant checks zone-series order, dedup and cap** — resolved: `invariants-extra.ts:2349-2374` enforces cap 4, ascending order and unique `(cropId, yearIndex)` per zone; `assertHistoryAndGradedLots` is live via `invariants.ts:144`. (The cross-consistency gap is separately reported as FH-B.)
- **Formerly dead lease helpers now live** — `leaseNoticeRequiredDay` / `missedNoticeRecurrenceDay` (`lease-shared.ts:21-30`) consumed by `lease-engine.ts` (`:1587`, `:1630`, `:1661`, `:1697`) and `leases.ts` (`:236`, `:242`); `expireRentRenegotiations` live via `financial-lifecycle.ts:344` and `obligations-night.ts:401`; `renewLeasesOnNoticeDay` / `settleDueCropShare` live via `finance/lending-night.ts:130-131`; `request_rent_renegotiation` / `renegotiateLeaseRent` live via `registry/land-auctions.ts:675-727`. Not recorded as dead or advisory-only.
- **Land/parcel helpers live** — `parcel-transfers.ts` buy/sell economics and `registry/leases.ts` persist revalued land quote at purchase and quote at sale; capital gain is a zero-floored revaluation; financed purchase enforces the LTV minimum down payment.
- **Soil/features/history in status reads; zoned stands in NAV** — `get_field_status` publishes `fieldHistory` (`observability.ts:1115-1121`), soil class/parcel features and drainage; `realism/zone-nav.ts#zoneCropValues` is consumed by `scoring.ts#computeNav` for zone stands.
- **`zonedRotationPenaltyFactor` and `zoneBriefingAlerts` present** — both are live symbols (`field-history.ts:538`, `zone-observation.ts:45`, called at `observe-views.ts:5034`); the observability *content* gap is FH-C above, not a dead-symbol claim.
