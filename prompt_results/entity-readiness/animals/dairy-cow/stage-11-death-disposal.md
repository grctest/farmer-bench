# Stage 11 — Death, disposal and disease failure

## Scope

A dead, permanently withdrawn or antibiotic-screen-failed cow must not become
cash or inventory; mortality/disposal cost is real; a mastitis surge, HPAI hold
or full tank dump must be a durable observable failure; sale/shipment attempts
must roll back.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Nightly mortality | `advanceHerdForTick` → `settleMortality` (health, feed/water sufficiency, thermal, disease, `mastitis>=4 → 0.02/365`, overstock, hazard, neonatal) → integer head loss; value write-off via `livestock-value.ts#livestockWriteOffEntries` / `removeHeadAndValue`, matched ledger posting | source-verified |
| Dead animals | individual `isDeadAnimal`/`status='dead'`; `livestockSaleGate` → `DEADSTOCK_NOT_SALEABLE`; whole-herd dead stock also refused | source-verified |
| Clinical sickness | persisted `isClinicallySick` → `CLINICAL_SICK`, checked first, blocks all outlets before any write | source-verified |
| Disposal | `husbandry_task task=dispose`: renderer 5,000 ¢ or compost 1,500 ¢ (requires fresh bedding pile within 30 d); `disposalClock` fines late disposal | source-verified |
| Withdrawal / HPAI | `livestockSaleGate` withdrawal/quarantine blocks; HPAI hold blocks milk collect and sale and `quarantined:true` blocks cow sale; `milkHoldStatus` persists absolute tick | source-verified |
| Antibiotic screen | `HERD.antibioticScreenPositive` rejects collect and sale with `ANTIBIOTIC_SCREEN_POSITIVE`; `sellLivestockProduct` returns `preAuditState` so no receivable/lot is created | source-verified |
| Full tank dump | `tankDumpShare ≥ 1` → per-head output 0 and sale `COOLER_FAILURE`; notices `WARM_TANK`/`COOLER_FAILURE`; alert emitted | source-verified |
| Failed sale rollback | handlers return the saved `preAuditState` on gate refusal (e.g. `milkOutletBlock`, lot block, certification) | source-verified |
| Invariants | `assertStateInvariants` rejects negative reserves, negative SCC, invalid lactation, invalid `milkHoldUntilTick`, invalid `tankTempC` range | source-verified |

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Exposed / schema | pass — `husbandry_task dispose`, `manage_livestock depopulate/report_disease`, `cull_livestock` | source-verified |
| Reachable | pass — disposal/vet costs; enabling tools name recovery | source-verified |
| Executed | wired — mortality settles head + value; disposal charges a cost | source-verified |
| Effective | pass — dead/withdrawn/HPAI/clinical paths refuse sale; screen rejects | source-verified |
| Observable / recoverable | pass — notices/alerts + specific codes + enabling tools | source-verified |
| Settled / durable | pass — write-offs/charges post once; holds persist | source-verified |
| Repeatable / economical | not probed | — |

## Findings

- No additional defect raised here. The collect warm-tank full-dump defect
  (F-01) is a failure-event issue that lands in this stage too: a milk shipment
  attempted at 5 °C is lost wholesale rather than graded.
- Note: a "tank reached full dump" is durable and observable (zero production +
  notice + alert), but a "permanently withdrawn" cow is represented by the
  withdrawal clock, not a separate dead/withdrawn status; a cow cannot be sold
  while the clock runs, which satisfies the guard.

**Stage outcome:** source-verified as implemented; runtime not re-probed.
