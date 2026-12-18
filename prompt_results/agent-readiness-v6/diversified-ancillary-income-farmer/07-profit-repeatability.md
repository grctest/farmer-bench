# Stage 7 - Profit and repeatability

**Audit header:** seed `1` (designated) - ruleset `realism_v1` - opening `standard` -
horizon 365 days / 1,460 ticks - source-only, runtime **not re-probed**.

## Scope

Run two offering/settlement cycles (or an equivalent second-season path) through day 365, test
denied coverage, exhausted caps, duplicate annual settlement, retirement and invariant
durability, and separate technical support from economic viability.

## Cycle-by-cycle trace

| Cycle | Second cycle within the 365-day horizon | Evidence class | Source | Result |
| --- | --- | --- | --- | --- |
| Agritourism event | second event same day/season | source-verified | daily caps only, no per-event once key; 40-event lifetime cap | pass until 40, then **dead** (F18-18) |
| Energy site-year | second settlement | source-verified | `energy-settlement:` once key per site-year; next year is outside the horizon | once only in a 365-day run |
| Power export | second meter credit | source-verified | `power-export-settlement:<year>:<sequence>`; sequence increments per meter credit | pass |
| Digester year | second settlement | source-verified | `biogas-settlement:` once key; next year outside the horizon | once only in a 365-day run |
| Digestate application | second application | source-verified | per-field/day stamp; next day allowed | pass while digester exists |
| Custom work (record path) | second job | source-verified | per-phase accumulator + season cap | pass |
| Custom work (accept path) | second job | source-verified | no per-phase accumulator; caller offer ids | pass, but over-pays (F18-07) |

## Guard-path matrix

| Guard | Public call that triggers it | Result | Evidence class | Safe? |
| --- | --- | --- | --- | --- |
| Denied coverage | host > 20 heads without policy | `INSURANCE_REQUIRED` + `enroll_non_crop_policy` | source-verified | message correct, but the named tool cannot enroll natively (F18-02) |
| Exhausted phase cap | repeat ancillary within phase | `recordedCents: 0`, code `OK` (cash unchanged) | source-verified | safe |
| Exhausted season cap | repeat across phases | same, `remainingSeasonCapCents: 0` | source-verified | safe |
| Duplicate annual energy settlement | second `settle_energy_contracts` | `ALREADY_SETTLED` | source-verified | safe |
| Duplicate annual biogas settlement | second `settle_biogas_revenue` | `ALREADY_SETTLED` | source-verified | safe |
| Duplicate conversion | second `convert_field_to_energy` | `ALREADY_CONVERTED` | source-verified | safe |
| Duplicate digester | second `build_digester` | `ALREADY_BUILT` | source-verified | safe |
| Duplicate digestate | same field/day | `ALREADY_APPLIED` | source-verified | safe |
| Repeat retirement | second `retire_enterprise` | `NOT_FOUND` | source-verified + committed-artifact | safe |
| Repeat custom-job accept | second `accept_custom_job` | `ALREADY_ACCEPTED` -> **HARNESS_ERROR** | source-verified | **unsafe** (F18-06) |
| Oversized owner hours (accept) | `accept_custom_job` | `CAPACITY_EXCEEDED` | source-verified + committed-artifact | safe |
| Oversized owner hours (record) | `record_ancillary_income` without `ownerHours` | settles | source-verified | **unsafe** (F18-11) |

## Invariant durability

- `extendedSystems.diversified`, `extendedSystems.power` and `extendedSystems.ancillary` are part
  of `FarmState`, canonically serialized and restored with snapshots.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` calls
  `assertDiversifiedState` and `assertLeverageState` on the Night close and on persisted reads;
  the ancillary sub-seam is checked by `assertExtendedSubSeams`.
- The custom-job market seam has no validator (gap noted in F18-22).
- Energy fields skip agronomy soil settlement (comment/code mismatch, stage 3 note), so their
  soil state is durable but does not advance while converted.

## Technical support vs economic viability

**Technical support: partially functional.** Every stage has a registered public tool and a
real engine path; settlement is once-keyed; NAV counts the assets and liabilities once. The
defects are provider-surface omissions (F18-02/F18-03/F18-04), one harness-error retry
(F18-06), one wrong cash posting (F18-05), cap-accounting defects (F18-07/F18-09), and
lifecycle/orphan issues (F18-12/F18-15/F18-16/F18-18).

**Economic viability: not established.** No fixed-seed 365-day run was executed (not
authorized). Source arithmetic only:

- Agritourism: no capital; gross per event is `pricePerHead * heads * standingFactor`
  (e.g. u-pick 60 heads at 1,800c = 108,000c before ~10,800c labour), bounded by 40 events
  lifetime and by 8 owner-hours/day. Strongly cash-positive.
- Field-to-energy: `energyNavDeltaCentsPerAcre` is -330,000c (solar) and -540,000c (wind);
  annual revenue is 120,000/160,000c per acre against 900,000/1,400,000c capital. Negative
  inside one year; payback is multi-year.
- Digester: `digesterNavDeltaCents()` is 0 before the 3,000c digestate costs; approximately
  capital-preserving, not profitable in one season.
- Custom work: positive but bounded by 4,000,000c per cap universe (8,000,000c combined).
- Wage-only work: positive, bounded by the same 4,000,000c season ceiling, with a
  caller-chosen wage.

A seed-1 run could therefore be profitable (agritourism alone is strongly cash-positive),
but this audit does not claim it. Neither generic reference profitability nor one
seed establishes persona profitability; the committed reference year is unprofitable on all
three seeds (committed-artifact).

## Evidence matrix

| # | Claim | Evidence class | Source | Result |
| --- | --- | --- | --- | --- |
| 1 | Every guard returns a registered code or a documented OK-with-zero | source-verified | tool-code check | one exception (F18-06) |
| 2 | Duplicate annual settlements are refused | source-verified | once keys | pass |
| 3 | Invariants survive the next tick/phase/year boundary | source-verified | canonical state + hub calls | pass (except unvalidated custom-job seam) |
| 4 | Scoring includes the diversified assets and liabilities | source-verified | structures bucket; obligations | pass |
| 5 | A second agritourism cycle is possible after the cap | source-verified | 40-event cap, no prune | **fail** (F18-18) |
| 6 | A fixed-seed 365-day run reaches terminal state without harness faults | runtime-probed | none | **not verified** |
| 7 | The persona is profitable on seed 1 | runtime-probed | none | **not established** |

## Stage verdict

**Partially functional technically; economic viability not established.** Repeatability inside
the year holds for events, applications and the record-path jobs; annual settlements are
once-per-year by design. One guard path (repeat accept) is misclassified as a harness fault, and
one cap path (posted offers) can be re-used beyond its intended phase bound.
