# soybean_aphid - findings and fixes

Ranked findings for the `soybean_aphid` audit. Source-verified unless noted; runtime not re-probed. No Critical or High finding.

## WLD-SBA-M1 - Aphid harvest settlement is priced by disease pressure

- **Severity:** Medium | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/crop-completion-harvest.ts:1232-1250,1277-1286`.
- **What:** a persisted insect profile (`soybean_aphid`) is priced against `diseasePressure` (soybean white-mould infection pressure) whenever it is non-zero, on top of the disease factor already applied at `:1013-1028`; with zero disease pressure the aphid settles nothing.
- **Why:** mis-attributed and double-counted loss; `pestEconomics` is not the aphid's economics.
- **Fix:** store and price each settled profile's own pressure, or skip cross-guild pricing.
- **Positive regression:** persisted aphid profile, insect pressure 0.4, disease 0 -> aphid factor applied once from 0.4.
- **Negative regression:** persisted aphid profile, insect 0, disease 0.4 -> no aphid factor.

## WLD-SBA-L1 - Degree-day helpers are advisory-only

- **Severity:** Low | **Where:** `src/farmbench/engine/pests.ts:905-923,1062-1130,1192-1248`.
- **What:** `pestDegreeDayPressure` is observation/advice only; `pestDailyGrowth` and `projectResistanceTrajectory` have no production caller. `pestLossBand` now has a settlement caller via `pestSettlementEconomics` (`crop-completion-harvest.ts:1280`).
- **Fix:** keep them labelled advisory; never credit them as settlement.
- **Regression:** no settlement caller for the advisory helpers; `pestLossBand` keeps its settlement caller.

## WLD-SBA-L2 - Threshold alert collapses guilds and consumes non-pest scouting reads (NEW-01 in the prior run)

- **Severity:** Low | **Where:** `src/farmbench/engine/pests.ts:656-688`; `src/farmbench/tools/registry/field-work.ts:915-940`.
- **What:** `scout_field` stores `max(weeds, insects, disease)` with focus weed/pest; the alert feeds that scalar to every guild, so a moisture/stand walk or a disease spike can trigger an aphid alert.
- **Fix:** persist per-guild pressure (or profile id + pressure) and alert only on the selected guild.
- **Positive regression:** high insect pressure, low disease -> aphid alert with the right pressure.
- **Negative regression:** high disease only -> no aphid alert.

## WLD-SBA-L3 - Profile treatment cost is advisory, not the ledger charge

- **Severity:** Low | **Where:** `pests.ts:304-312` versus `src/farmbench/tools/registry-work-orders.ts:1790-2070`.
- **What:** the 2,200 c/acre constant drives threshold advice; `pestTreatmentChargeCents` is billed only for completed weed passes (`src/farmbench/engine/agronomy.ts:775-815`), while an aphid spray posts catalog product plus application.
- **Fix:** use the catalog-derived spray cost in the threshold, or label the profile figure provisional.
- **Regression:** threshold cost equals the charge; caller cost/efficacy still rejected.

## WLD-SBA-L4 - The live pressure "accumulator" is one day deep

- **Severity:** Low | **Where:** `src/farmbench/engine/agronomy.ts:912-944`; `src/farmbench/engine/pests.ts:87-116`.
- **What:** each tick restarts from fixed base pressure, so pressure is a closed-form daily value rather than a persisted epidemic.
- **Fix:** persist the accumulator on the stand or document the closed-form model.
- **Regression:** multi-day pressure rises until a spray and drops after; determinism preserved.

## Enhancement pass summary

Re-verified against current source (seed 42, current ruleset, standard diversified farm, 365 days; no runtime probe). Prior findings: harvest mis-attribution (M1), advisory degree-day band (L1), threshold alert/non-pest reads (L2), treatment cost (L3) confirmed. New: L4 (one-day accumulator). No finding invalidated; no new Critical.
