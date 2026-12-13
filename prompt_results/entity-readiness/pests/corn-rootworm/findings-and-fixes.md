# corn_rootworm - findings and fixes

Ranked findings for the `corn_rootworm` audit. Source-verified unless noted; runtime not re-probed. No Critical or High finding.

## WLD-CRW-M1 - Insect harvest settlement is priced by disease pressure

- **Severity:** Medium | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/crop-completion-harvest.ts:1232-1250,1277-1286`.
- **What:** `settlementProfile` may resolve to the persisted insect profile (`corn_rootworm`) through `settledPestProfileId`. The pressure passed to `pestSettledValueFactor`/`pestSettlementEconomics` is always `diseasePressure` (stand infection pressure). With disease pressure > 0 the rootworm max loss/efficacy is applied to a disease reading, on top of the disease factor already applied at `:1024-1028`. With disease pressure 0 the rootworm profile settles nothing.
- **Why:** Mis-attributed and double-counted loss; the reported `pestEconomics` is not the rootworm economics.
- **Fix:** Price each settled profile against its own persisted pressure (store the insect pressure with the profile id, or select a disease profile for the disease pressure and skip cross-guild pricing).
- **Positive regression:** persisted rootworm profile with insect pressure 0.4 and disease pressure 0 -> rootworm factor applied once from 0.4.
- **Negative regression:** persisted rootworm profile with insect pressure 0 and disease pressure 0.4 -> no rootworm factor; disease priced once.

## WLD-CRW-L1 - Degree-day helpers are advisory-only

- **Severity:** Low | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/pests.ts:905-923` (`pestDegreeDayPressure`); `:1062-1130` (`pestDailyGrowth`); `:1192-1248` (`projectResistanceTrajectory`).
- **What:** `pestDegreeDayPressure` is only used by observation/advice (`observe-views.ts:2698`, `observe-alerts.ts:2073`, `field-work-advisory.ts:232`); `pestDailyGrowth` and `projectResistanceTrajectory` have no production caller. `pestLossBand` is now live through `pestSettlementEconomics` (`crop-completion-harvest.ts:1280`), unlike the prompt's older premise.
- **Fix:** Keep them labelled advisory (already done in `harvestExplainView`); do not credit them as settlement.
- **Regression:** an audit assertion that these helpers have no settlement caller; `pestLossBand` retains its settlement caller.

## WLD-CRW-L2 - Threshold alert collapses all guilds and scouting focuses to one scalar

- **Severity:** Low | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/pests.ts:656-688`; `src/farmbench/tools/registry/field-work.ts:915-940`.
- **What:** `scout_field` stores `pressure = max(weeds, insects, disease)` with focus weed/pest; `pestObservationAlerts` feeds that scalar as all three guilds. A disease spike or a non-pest walk can select and alert the wrong profile.
- **Fix:** persist per-guild pressure (or the selected profile id and its pressure) and feed only that guild to the alert.
- **Positive regression:** high rootworm insect pressure with low disease -> rootworm alert with the correct pressure.
- **Negative regression:** high disease pressure alone -> no rootworm alert.

## WLD-CRW-L3 - Profile treatment cost is advisory, not the ledger charge

- **Severity:** Low | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/pests.ts:304-312` (`pestTreatmentChargeCents`) versus `src/farmbench/tools/registry-work-orders.ts:1790-2070`.
- **What:** The 2,600 c/acre constant drives threshold advice; `pestTreatmentChargeCents` is billed only for completed weed passes (`src/farmbench/engine/agronomy.ts:775-815`), while a rootworm spray posts catalog product cost plus application/machinery, so the advertised per-acre figure does not reconcile to a spray charge.
- **Fix:** Use the catalog-derived spray cost in the threshold decision, or publish the profile figure explicitly as a provisional threshold input.
- **Positive regression:** threshold net benefit uses the same per-acre cost the ledger will charge.
- **Negative regression:** a caller-supplied cost/efficacy is still rejected or ignored.

## WLD-CRW-L4 - The live pressure "accumulator" is one day deep

- **Severity:** Low | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/agronomy.ts:912-944` (base `{weeds:0.1, insects:0.08, disease:0.05}` re-supplied every call); `src/farmbench/engine/pests.ts:87-116`.
- **What:** `advancePestPressure` implies persistence, but each tick restarts from constants, so pressure is a closed-form function of day/days-planted/weather, not an epidemic that accumulates.
- **Fix:** Persist the accumulator on the stand (or document the closed-form model as intentional).
- **Positive regression:** multi-day pressure is monotone until a spray and drops after one.
- **Negative regression:** a fixed day/seed reproduces the same value (determinism preserved).

## Enhancement pass summary

Re-verified against current source (seed 42, current ruleset, standard diversified farm, 365 days; no runtime probe). Prior findings: harvest mis-attribution (M1) confirmed; advisory degree-day band (L1) confirmed with the `pestLossBand` update; threshold alert (L2) confirmed; treatment cost (L3) confirmed. New: L4 (one-day accumulator). No finding invalidated; no new Critical.
