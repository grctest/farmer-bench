# Gate 7 - Recoverable at real cost

Care, walk, yard repair, reassignment, predator control, disposal and replacement must be
reachable, bounded and charged once.

| Recovery | Cost / bound | Evidence |
|---|---|---|
| Feed / water / vet care | Published care costs via `manage_livestock` care actions; `recordCareTask`. | care.ts, species-husbandry.ts:517 |
| Walk | 800c per chore, once per phase tick (`PRECONDITION_FAILED` on repeat). | species-husbandry.ts:213-219, 296-303 |
| Yard repair | 12,000c, requires confined housing or a structure. | 220-226, 487-495 |
| Yard water | 400c, tops 40 L and refreshes water stamp. | 72-74, 227-233, 508-517 |
| Reassign | Free id append, bounded by cap, requires live/fit/fresh dog. | predation.ts:304-345 |
| Predator control | Priced `PREDATOR_CONTROLS` (8k-35k). | predation.ts:83-108, 480-528 |
| Disposal | render/compost/bury 1,800/400/600c, records disposal task. | 134-163, 531-563 |
| Replacement | New `buy_livestock` purchase. | registry-livestock-sales.ts:2056-2120 |

Idempotency: same-tick chore guard (species-husbandry.ts:296-303); aerate/treat style day stamps are
not applicable here. Repair restores deterrence only through a fit, freshly walked dog because
`guardianWalkReduction` still requires walk freshness and health (590-634).

## Verdict: Partially functional
All paid recoveries exist and are bounded. The **range/no-structure yard is unrecoverable**
(finding G1): neither `repair_yard` nor `water_yard` can set `secured` for that dog.
