# Fusarium head blight - findings and fixes (fresh audit)

Fixed setup: seed 42, `realism_v1`, standard diversified farm, 365-day horizon. Runtime: **not re-probed**. Severity per the brief rubric. Prior-run ids are preserved where the independently re-derived finding matches; every status below is re-verified in current source.

---

## FB-1 - Whole-field winter-wheat harvest never stamps DON (Medium)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/crop-completion-harvest.ts:973-979` (`donRiskPct` and `fusariumRejected` set only when `crop.id === 'barley'`), lot stamp `:1326`, consumer `src/farmbench/engine/drying.ts:1331` (`mycotoxinRiskIndex` reads `donRiskPct` via `mycotoxinRiskContextForLot` `:1274-1294`).
- **Why it matters:** the mycotoxin authority is advertised as a floor a cool dry bin cannot hide. On the whole-field path a winter-wheat lot carries no `donRiskPct`, so its head-blight risk never raises the index. The zoned path already does it for both crops (`src/farmbench/engine/crop-zone-commit.ts:531-532`), proving the intended contract and the inconsistency. Reachability: zoned fields settle through `settleZonedHarvest` (`crop-zone-commit.ts:1049`, fanned out at `scheduler/index.ts:2582-2594`); the whole-field path applies on fields without zones (e.g. a non-spatial ruleset).
- **Exact fix:** in the `winter_wheat || barley` branch set `donRiskPct = diseasePressure > 0 ? Math.round(diseasePressure * 100) : undefined` for both crops and keep `fusariumRejected`/malting logic barley-only.
- **Positive regression:** winter wheat harvested with `diseasePressure = 0.6` on a zone-less field yields `donRiskPct = 60` and a raised `mycotoxinRiskIndex` at sale.
- **Negative regression:** dry heads (`diseasePressure = 0`) leave no `donRiskPct` and an unchanged index.

---

## FB-2 - No crop-bound fungicide window for winter wheat (Medium)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/pests.ts:1237-1282` (`CropSprayWindowRule.cropId` union and `CROP_SPRAY_WINDOWS` lack `winter_wheat`); consumer `src/farmbench/engine/observe-alerts.ts:1310-1328`.
- **Why it matters:** winter wheat is a host and is protected at harvest, but only barley gets the flowering-relative window alert with a deadline. The wheat spray timing is a hidden prerequisite.
- **Exact fix:** widen the union at `pests.ts:1238` and add a `winter_wheat` rule (`profileId: 'fusarium_head_blight'`, `enablingTool: 'spray_field'`, 7/7 days around flowering, `actionPressure` from `PEST_PROFILES.fusarium_head_blight.actionThreshold`).
- **Positive regression:** winter wheat at flowering with pressure >= 0.16 raises `crop:spray_window:winter_wheat:<field>` with `deadlineDay`.
- **Negative regression:** outside the window or below action pressure yields no alert.

---

## FB-3 - Published 0.3 max loss does not bound the head-timing settlement (Medium)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/crop-quality.ts:1968-1993` (`fusariumTimingAdjustment` hardcodes `0.7 - pressure*0.1`, `0.88`, `1 + 0.05*(1-pressure)` and never reads `PEST_PROFILES.fusarium_head_blight.maxYieldLossPct`).
- **Why it matters:** at pressure 1 the value factor is 0.6 (40% loss) and at 0.5 it is 0.7 (30%), while the profile publishes 0.3 as the maximum. Changing the profile does not change settlement, so the published band and the applied band can diverge.
- **Exact fix:** pass the profile (or its `maxYieldLossPct`) into `fusariumTimingAdjustment` and derive the untreated factor as `1 - pressure * maxYieldLossPct`, keeping the sprayed premium bounded.
- **Positive regression:** raising `maxYieldLossPct` lowers the harvest value factor monotonically at fixed pressure.
- **Negative regression:** zero-pressure harvest is unchanged by the profile value.

---

## FB-5 - Pest threshold alert uses a constant crop value (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/observe-views.ts:4426` calls `pestObservationAlerts(state)` with no catalog; fallback `src/farmbench/engine/pests.ts:593` (`PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE = 100_000`).
- **Why it matters:** the catalog-derived crop value (`pests.ts:600-610`) is bypassed in the live observation, so the economic threshold shown by the alert is not the crop's own.
- **Exact fix:** thread the catalog through `ObservationOptions`/`buildObservationContext` and pass it at `observe-views.ts:4426`.
- **Positive regression:** a barley alert computes its threshold from 42,750¢/acre.
- **Negative regression:** without a catalog the fallback is used and labelled.

---

## NEW-01 - DON risk ignores head-spray protection (Medium)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/crop-completion-harvest.ts:973-979` (`donRiskPct = round(diseasePressure * 100)` regardless of `sprayedAtHead`), `src/farmbench/engine/crop-quality.ts:1868` (`MALTING_DON_REJECT_RISK_PCT = 50`), refusal `crop-quality.ts:2316-2324`.
- **Why it matters:** a timely head fungicide protects grade/value but not the toxin stamp. At pressure >= 0.5 the barley lot is refused at every outlet even after a compliant spray, so the treatment's advertised benefit does not reach the toxin authority.
- **Exact fix:** apply the profile's `treatmentEfficacy` to the pressure used for `donRiskPct` when `sprayedAtHead` (e.g. `round(diseasePressure * (1 - 0.6 * protectedShare) * 100)`), leaving the unsprayed value unchanged.
- **Positive regression:** sprayed barley at pressure 0.6 stamps `donRiskPct < 50` and stays eligible.
- **Negative regression:** unsprayed at 0.6 stamps 60 and is refused; dry heads stamp nothing either way.

---

## NEW-02 - The 2,400¢/acre control cost is not what a treatment charges (Medium)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/pests.ts:415` (profile cost), `src/farmbench/engine/crop-operations.ts:932-971` (spray posts product inventory value), `src/farmbench/catalog/data/products/crop_protection.json:36-44` (`fungicide-generic` 4,100¢/L), `src/farmbench/engine/application-constraints.ts:741-753` (max 1 L/ac), and `src/farmbench/engine/agronomy.ts:773-815` (`weedCompletionCharges` applies `pestTreatmentChargeCents` to `operation === 'weed'` with a settled profile).
- **Why it matters:** the advisory threshold and the harvest stamp use 2,400¢/acre, but the actual pass costs the catalog product value (up to 4,100¢/acre at full rate) plus machine cost; conversely, a herbicide weed pass on a field whose settled profile is fusarium is billed 2,400¢/acre instead of the weed-ladder 2,800¢. The economics the agent sees and the economics it pays disagree.
- **Exact fix:** either charge the profile's published application cost on a matching `spray_field` completion (per-acre, state-derived) or make `pestTreatmentDecision`/`pestSettlementEconomics` read the realized catalog cost; restrict `weedCompletionCharges` to weed-kind profiles (`candidate.kind === 'weed'`) so a disease profile never prices a weed pass.
- **Positive regression:** a fusarium fungicide pass debits the same per-acre cost the threshold used.
- **Negative regression:** a weed pass on a fusarium-settled field is priced by the weed ladder, not the disease profile.

---

## NEW-03 - Persisted infection pressure is a last-tick snapshot, not the flowering-window maximum (Medium)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/crop-zones.ts:1944-1959` (pressure computed per tick), `src/farmbench/engine/agronomy.ts:1934-1936` (telemetry written only when `infectionPressure > 0`, overwriting the prior value), persisted field `stand.infectionPressure` consumed at `crop-completion-harvest.ts:949-979`.
- **Why it matters:** the harvest grade/DON consequence reads whichever wet flowering tick last had positive pressure. A severe early-flowering infection followed by a milder wet day is replaced by the milder number; a dry tail preserves the earlier value only because zero writes are skipped. There is no accumulation or max, so the settled loss is not monotone in outbreak severity.
- **Exact fix:** persist a rolling maximum (or an accumulated infection integral) on the stand during `susceptibleStages`, and settle from that value; keep the latest-read field for observation.
- **Positive regression:** two wet flowering days at 0.8 then 0.3 settle at 0.8.
- **Negative regression:** a single dry day does not change the persisted maximum.

---

## NEW-04 - No beneficial release can target the head-blight guild (Medium)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/beneficials.ts:24-57` (`BENEFICIAL_PROFILES.targetPestIds` are only `soybean_aphid`/`corn_rootworm`), `:310-326` (`cropRelevantPestIds`/`beneficialTargetsCrop`), `:149-151` (`INCOMPATIBLE_BENEFICIAL`), consumer `src/farmbench/engine/agronomy.ts:1687-1692`.
- **Why it matters:** the documented beneficial-suppression path is structurally inert for `fusarium_head_blight` on both hosts because every release is refused before any ledger write. The agent's only in-season disease lever is chemistry.
- **Exact fix:** add at least one beneficial profile targeting `fusarium_head_blight` (with a provisional register row), or make the refusal data name which guilds are unsupported so the agent stops retrying.
- **Positive regression:** a release targeting the head-blight guild is accepted on wheat and lowers the suppression factor.
- **Negative regression:** an unrelated beneficial is still refused with `INCOMPATIBLE_BENEFICIAL` and no ledger move.

---

## NEW-05 - `pestDailyGrowth` is a dead export (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/pests.ts:1062-1108`; no caller in `src/` (the live pressure path uses `advancePestPressure` + `pestWeatherGrowthFactor`).
- **Why it matters:** a published helper with no caller invites audits or agents to credit it as live growth; it also duplicates part of the wetness math.
- **Exact fix:** delete it, or mark it explicitly advisory with a doc comment and a test-only consumer.
- **Positive regression:** a caller-census test asserts every exported pest helper has a caller or an advisory label.
- **Negative regression:** removing it leaves the live pressure path bit-identical.

---

## Summary

| Finding | Severity | Status |
|---|---|---|
| FB-1 | Medium | Open |
| FB-2 | Medium | Open |
| FB-3 | Medium | Open |
| FB-5 | Low | Open |
| NEW-01 | Medium | Open |
| NEW-02 | Medium | Open |
| NEW-03 | Medium | Open |
| NEW-04 | Medium | Open |
| NEW-05 | Low | Open |

Counts: 0 Critical, 0 High, 7 Medium, 2 Low. Runtime was not re-probed.
