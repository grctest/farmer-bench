# Stage 5 — Control installation (rabbit)

Scope: verify `repellent` is charged, capped, decays, enforces payback by default, and suppresses rabbit in the live damage math. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Catalogue | `WILDLIFE_CONTROLS` (`:108-116`), `wildlifeControlCatalogue` (`:162-184`) | source-verified | targets rabbit/deer/goose; cost 900c/ac, eff 0.38, 30 d, hab 0.009 |
| Cost charge | `installWildlifeControl` (`:618-621,645-657`) | source-verified | `max(1, round(acres × cost))`, one ledger entry |
| Cap / duplicates | 4 (`:132`), guards `:609-617` | source-verified | `DUPLICATE_CONTROL`, `RECORD_CAP_EXCEEDED` before ledger |
| Habituation / duration | `controlEfficacy` (`:261-281`) | source-verified | 3-dp daily decay, 0 after 30 days |
| Suppression | `wildlifeDamageRemainingForSpecies` (`:398-417`) | source-verified | reduces the rabbit damage term |
| Payback default | `tools/registry/wildlife.ts:125-131` + `wildlife.ts:633-635` | source-verified | enforced unless `advisoryOnly === true` |
| Economic totals | `wildlife.ts:344-345,381-388,678-693` | source-verified | per-acre and acre-scaled figures both published |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `install_wildlife_control`, M/A/E, `schemaWithExtraArgs(...,{advisoryOnly:{type:'boolean'}})` (`tools/registry/wildlife.ts:111-117`) |
| Registration / availability | single entry order 91.2; aliases `control_id`/`field_id` |
| Handler | `tools/registry/wildlife.ts:118-145` |
| Engine mutation | guards field → product → duplicate → cap → funds → payback → ledger → record (`:602-657`) |
| Scheduler/Night caller | none; efficacy recomputed from clock |
| Persisted state / invariants | `field.wildlife.controls` with unique `WC-` id (`:636-664`); cash from ledger |
| Observation / alert | result carries cost, targets, thresholds, totals, payback flags (`:678-693`) |
| Ledger/NAV settlement | `crop_protection` debit / `cash` credit once |
| Evidence class | source-verified (no runtime probe) |

## Stage-specific trace

A 40-acre install charges `40 × 900 = 36,000c` and reports acre-scaled benefit totals (WLD-rabbit-04 resolved). Duplicate installs are refused while efficacy > 0, so a 30-day-expired control can be reinstalled. Because `repellent` targets three species, `wildlifeTreatmentDecision` evaluates the highest observed pressure across those targets; `targetObservedPressure` (`:286-296`) prevents a rabbit-only install from claiming payback from a non-target species.

## Findings

None open at this stage. Resolved: WLD-rabbit-04, WLD-rabbit-05, WLD-rabbit-09. See `findings-and-fixes.md`.

## Regression scenarios

- Positive: default above-threshold install posts 36,000c once, returns payback true, lowers damage ~38%.
- Negative: duplicate / 5th-control / insufficient-cash / enforced below-threshold leaves cash and ledger unchanged.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `community.ts`, `emergency-response.ts`, `events.ts`, `observe-alerts.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
