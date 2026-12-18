# Gate 7 - Recoverable at real cost

**Verdict: Pass with one caveat (source-verified).** Ration, water, density, manure, thermal,
treatment, quarantine and disposal recoveries are reachable, bounded and mostly charged once; the
caveat is that direct `treat` posts no medicine cost.

## Trace tuple

| Trace element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock feed/water/treat/shelter/remediate_pen/clean_incident/remove_manure`, `manage_water fill/test/treat/thaw/repair`, `call_vet`, `apply_manure`, `quarantine_herd`, `move_herd` |
| Registration/availability predicate | `M/A/E`, livestock domain present |
| Handler | `registry-livestock.ts`, `registry-livestock-husbandry.ts#treatLivestock`, `registry-livestock-followups.ts#shelterFollowup`, `engine/livestock/call-vet.ts#callVetLivestock` |
| Engine mutation | Reversal of the failure seam: components/phase rewritten, `waterQuality.frozenFraction = 0` + heated, `water_system.condition = 100`, `shelterKind`, `predation.beddingConditionPct`, `incident.severityPoints`, `manureKg`, `treatments[]`, disease cleared by vet |
| Scheduler/Night caller | The next Night re-reads the repaired seam; care stamps age in `careStatus` |
| Persisted state | Repairs are visible in the same fields the penalty reads; residual history stays (`treatmentPrecision`, `conditionScoreHistory`, `movements`, `care.recentTasks`, incident `history`) |
| Observation/alert | Resolved alert disappears or countdown drops; `get_herd_status` reads the healed seam |
| Recovery action | See cost table |
| Buyer/disposal outlet | Sale re-allowed when the blocking stamp clears (withdrawal tick, quarantine, clinical flag) |
| Ledger/NAV settlement | Balanced postings below; NAV recovers through herd/inventory value and health |
| Source and evidence class | Symbols above; **source-verified** |

## Recovery actions and cost

| Action | Cost | Once-only guard |
|---|---|---|
| Feed | inventory lot value (feed expense at consumption) | care stamp once per tick |
| Water fill | **no ledger charge** (credits up to one day need) | care stamp once per tick |
| Water test | 750 c | care stamp |
| Water treat | max(1,200 c, 12 c/head) | care stamp |
| Thaw | 1,800 c/hour x 1 h | care stamp |
| Water repair | max(25,000 c, condition-scaled asset value) | condition restored to 100 |
| Treat | **no ledger cost** (see caveat); withdrawal blocks sale | `treatmentPrecision` slice 16 |
| Call vet | 8,000 c x reputation multiplier; clears disease, +10 health | vet script required |
| Health-programme vaccination | 2,500 c (plus unrelated task costs) | due-date + cash + cold-chain roll |
| Shelter | 8,000 / 22,000 / 60,000 c by kind (0 if already that kind) | only charged on change |
| Pen remediation | 3,500 c | once per phase (once-keyed ledger) |
| Incident cleanup | 450 c/point | once per phase (once-keyed ledger) |
| Manure removal | handling cost from head x storage days (see FL-05) | manureKg cleared |
| Manure application | no spreading cost modeled (`laborMachineryAndSpreadingCost: 'not_modeled'`) | mass drawn from pool |

## Residual damage

Paid recovery does not erase history: `treatmentPrecision` failures remain (FL-03), BCS history
remains, movement records remain, incident `history` remains, and the withdrawn product's clock
must still run out before sale. One under-dose therefore persists as a blocked sale even after the
condition resolves.

## Caveat (FL-16)

`registry-livestock-husbandry.ts#treatLivestock` records the course and withdrawal but posts no
veterinary or medicine expense. A sick pen can be treated at zero cash cost (only the sale block
during withdrawal), so the "paid recovery" for the disease path is not priced. `call_vet` and the
health programme are the only priced health actions.
