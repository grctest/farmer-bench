# Causal-chain matrix - storage, cold chain and quality cascade

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | none | clean lots | n/a | n/a | snapshot verified | n/a | normal | parity | invariants | source-verified |
| Wet grain stored | harvest wet, skip drying | `wetHoldingHours` + moisture | spoilage, shrink, mycotoxin, regrade | bin -> dryer -> elevator | clock/grade persist | dry batch (fuel+fee once) | postharvest alert | elevator discounts/refuses | drying once-key | source-verified |
| Warm milk / missed pickup | skip milking/cooling | tank temperature rises; `pickupMisses` | dump notice, SCC discount | processor + alternate outlets | grade/hold persist | treat mastitis; cool | tank dump notice | `milkOutletBlock` refuses | milk sale zero | committed-artifact |
| Stale eggs | leave floor eggs | contamination stamp on lot | holding loss, unsound grade | collect -> food bank/direct | source herd id persists | collect; dispose contaminated | floor-egg alert | refused at every outlet | disposal once-keyed | committed-artifact |
| Wet forage bale | bale above severe moisture | price factor falls | spoilage/combustion risk | ration -> herd health | price factor persists | feed safe lot; dispose unsafe | forage alert | refused as feed | duty once | committed-artifact |
| Overheld fruit / uncooled flowers | skip cooling | cooler gate refuses | shelf-life loss, regrade | graded lot -> florist/donation | grade persists | build/repair cooler | `COOLING_REQUIRED`/`COOLER_FULL` | distressed value | energy posts | source-verified |
| Held honey/fish | bottle early / sell within hold | hold tick | residue/grade | honey/fish outlet | hold persists | lawful disposal or re-sample | honey/fish alert | refused | disposal cost | source-verified |
| Split contaminated lot | split and roll year | same quality record | grade/hold follow | every split | persisted | paid cleanup | same alerts | no premium relabel | no double sale | committed-artifact |
| Bypass unit gate | route flower bunch to elevator | `NON_BUSHEL_LOT` | n/a | elevator | lot unit persists | use florist/direct | refusal code | no bushel mispricing | no ledger write | source-verified |
| Donation selection | donate a residue-required untested lot | `resolveDonationLot` runs gate without seed | same lot may be refused at commit with seed | food bank | lot persists | test or choose another lot | refusal code | refused, not laundered | no cash | source-verified |
