# Stage 6 — Value effects

Persona question: is the valuation basis stable, is condition applied once, do shop/dealer/sale quotes agree with NAV, and can repeated low-condition repairs compound NAV?

## Gate result

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | Pass | All valuation helpers are exported: `fullConditionValueCents`, `withRecomputedResale`, `repairQuoteCents`, `dealerRepairQuoteCents`, `machineSaleQuoteCents`, `repairValueGainCents`, `repairNetNavCents`. [S] |
| Reachable | Pass | `repair_machine` and `manage_shop action=open|complete` call them; `computeNav` reads recorded `resaleValueCents`; scheduled service reads `machineMaintenanceCostCents`. [S] |
| Executed | Pass | `withRecomputedResale` is the single condition/resale writer with many live callers; `applyStructureConditionWrite` is the canonical structure writer. [S] |
| Effective | **Fail** (direct repair) | `dealerRepairQuoteCents` prices from `resaleValueAtCondition` (full × current condition) with no hours/age haircut, while NAV restores through `realisticResaleValueCents` — repeated low-hour/low-condition repairs mint NAV (MSH-16, Critical). [S] |
| Observable/recoverable | Pass | `repair_machine` result includes `publishedQuoteCents`, `publishedQuoteBasis:'full_condition'`, `chargedQuoteBasis:'current_resale'`, `valueGainCents`, `netNavCents`, so an agent can see the divergence. [S] |
| Settled/durable | Partial | Shop and Night service are NAV-safe; direct repair is not. Pivot-fire structure damage bypasses `applyStructureConditionWrite`, leaving NAV write-down stale and sale quote divergent (MSH-18). [S] |
| Repeatable/economical | **Fail** | Source arithmetic shows a positive NAV delta per direct repair cycle at low hour/age (MSH-16). [S] |

## Complete trace

- **Exact source symbols.** `src/farmbench/engine/machinery.ts`:
  - `#assetFullConditionValueCents:492-498` — stamped `fullConditionValueCents`/`fullResaleValueCents` wins; fallback `resaleValueCents*100/condition`.
  - `#fullConditionValueCents:501-503`, `#resaleValueAtCondition:506-518` — full basis × condition/100, condition applied once.
  - `#withRecomputedResale:561-574` — canonical condition write: stamps `condition`, `fullConditionValueCents`, and `resaleValueCents = realisticResaleValueCents(machine, bounded, asOf)`.
  - `#realisticResaleValueCents:580-595` — leased → 0; otherwise `appraisalResaleCents({appraisal: resaleValueAtCondition, engineHours, ageYears, haircutPct: USED_MACHINE_SALE_HAIRCUT_PCT=0.25})`.
  - `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents:122-137` — `wear=min(0.6,hours/5000)`, `aging=min(0.4,age*0.05)`, value `= round(appraisal*(1-wear-aging)*(1-haircut))`.
  - `#repairQuoteCents:1042-1054` — `max(1, round(resale*gain/100))`, express ×1.5.
  - `#dealerRepairQuoteCents:1062-1072` — `repairQuoteCents(resaleValueAtCondition(machine, machine.condition), gain, express)` (**no haircut**).
  - `#repairValueGainCents:1078-1091` — `realisticResaleValueCents(restored) - realisticResaleValueCents(current)` (with haircut).
  - `#repairNetNavCents:1094-1102` — `gain - cost`.
  - `#machineSaleQuoteCents:1905-1910` — `realisticResaleValueCents(machine, machine.condition, asOf)`.
  - `#machineMaintenanceCostCents:253-261` — `max(dealerRepairQuoteCents(machine, 100-condition, false), withRecomputedResale(machine,100).resaleValueCents - machine.resaleValueCents)`.
  - `#machineRepairQuote:1129-1172` — charges `dealerRepairQuoteCents` (no NAV floor).
  - `#applyStructureConditionWrite:540-552` — structure condition + resale + full basis written together.
  [S]
- **Live callers.** `withRecomputedResale` is called by wear (`machinery.ts:284`), repair (`:472`), fire (`:2521`), cold exposure (`machinery-system.ts:2654`), calibration/configure, crop-harvest loss, events, scenario opening, lifecycle drivers. `applyStructureConditionWrite` is called by structure wear Night, events, infrastructure assets, livestock/animal enterprises, machinery-repair structure repair, scenario opening — **but not by `settlePivotFireExposure`**. [S]
- **NAV consumer.** `src/farmbench/engine/scoring.ts:781` sums `machine.resaleValueCents` into machinery NAV; `structureNavBasisCents`/`structureWriteDownCents` (`:430-458`) price structures from `fullResaleValueCents` minus recorded `resaleValueCents`; `computeNav`/`scoreFarmRun` carry both holding and forced bases (`lat.md/scoring.md#NAV and outcomes`). [S]
- **Settlement parity.** Shop job: `full*gain` charge ≥ haircut NAV gain → no mint. Night service: charge floored at NAV gain → no mint. Direct repair: `full*condition*gain` unbounded vs haircut NAV gain → **mint possible** (MSH-16); handler reports the resulting `netNavCents` but does not block it. [S]
- **Stable basis.** `fullConditionValueCents` is stamped at opening (`scenario.ts:594-618`) and preserved by `withRecomputedResale`; repeated repairs at the same condition cannot compound from a falling resale basis. Condition is applied once per write, not twice, in `resaleValueAtCondition` → `realisticResaleValueCents`. [S]

## Source-derived example (MSH-16)

Seed-1 opening `planter_8row`: `condition=65`, `engineHours=null`, catalog resale 1,000,000c (`src/farmbench/catalog/data/equipment.json`). Full basis `F = round(1,000,000*100/65) = 1,538,462c`; hours/age haircut factor `h = (1-0-0)*0.75 = 0.75`. Dealer repair with gain 20:
- charge = `F*0.65*0.20 = 200,000c`
- restored NAV = `F*0.20*0.75 = 230,769c` (cash falls 200,000c, machine value rises 230,769c)
- `netNavCents = +30,769c` per repair from cash.

With `vendor:'yard'`, `labourCents = round(charge/2) = 100,000c` plus a parts-credit line, so the net is even more positive. Because `engineHours` stays null for implements, a wear→repair cycle can repeat. This is a source-derived money mint, not a runtime claim. [S]

## Structure divergence (MSH-18)

`src/farmbench/engine/machinery-system.ts#settlePivotFireExposure:1926-1939` writes `structure.condition - PIVOT_FIRE_CONDITION_POINTS` (6) directly on `machine_shed`/`fuel_tank` without recomputing `resaleValueCents` or stamping `fullResaleValueCents`. Opening structures are stamped by `scenario.ts:785-787` (`applyStructureConditionWrite`), e.g. `machine_shed` F = `2,000,000/0.70 = 2,857,143c`, recorded resale 2,000,000c. After a pivot fire, condition falls 6 points but `structureWriteDownCents = resale - full` stays at `-857,143c`, so NAV understates the loss by `F*0.06 ≈ 171,429c` per shed while `structureResaleValueAtCondition` quotes the lower conditioned value. Only a one-keyed liability (`losses`/`cash`) is posted. [S]

## Evidence matrix

| Claim | Class | Source |
| --- | --- | --- |
| Stable full-condition basis, condition applied once | [S] | `machinery.ts#assetFullConditionValueCents/#withRecomputedResale/#realisticResaleValueCents` |
| Shop & Night service NAV-safe | [S] | `shop.ts#openRepairJob:344-347`; `machinery.ts#machineMaintenanceCostCents:253-261` |
| Direct repair mint | [S] | `machinery.ts#dealerRepairQuoteCents:1062-1072`, `#repairValueGainCents:1078-1091`; `transaction-friction.ts#appraisalResaleCents` |
| Sale quote uses haircut basis | [S] | `machinery.ts#machineSaleQuoteCents:1905-1910` |
| Structure fire bypasses canonical write | [S] | `machinery-system.ts:1926-1939`; `scenario.ts:785-787`; `scoring.ts#structureWriteDownCents:440-458` |
| NAV readings from a real 365-day run | Not re-probed | Static evidence only |

## Stage verdict

**Partially functional.** Valuation authority is single-sourced and stable for wear, shop jobs and Night service, but direct repair and pivot-fire structure damage violate the NAV-consistency contract. MSH-16 is a Critical money-mint; MSH-18 is a High NAV mispricing.
