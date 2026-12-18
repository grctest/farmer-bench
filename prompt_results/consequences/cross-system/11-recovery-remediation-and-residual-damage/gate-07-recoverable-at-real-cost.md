# Gate 7 - Recoverable at real cost

**Verdict: PARTIAL**

**Evidence class: source-verified** for every price and bound below; no runtime cost was measured.

Every remedy is reachable and bounded, but three are not charged honestly: generic treatment is free, repair can add more NAV than it charges below 75% condition, and a residue failure has no remedy at all. The honey clearance can also be satisfied by non-matching evidence.

## Trace tuple and cost comparison

| Recovery | Public action | Cash / labour / parts | Downtime | Bounded gain | Residual damage | Once-only | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Treat (generic) | `manage_livestock action:treat` | **0 cents**, no inventory, no labour; withdrawal is the only cost | Withdrawal ticks (label) | Cure at a curing dose; withdrawal stamp | Treatment history | No charge to key | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock` (M-05) | source-verified |
| Treat (drench) | `manage_livestock action:drench` | 1,500c fee | 48 ticks | Health `+efficacy×2` capped 100 | Resistance accumulator | Fee per call | `src/farmbench/tools/livestock/registry-livestock-parasites.ts` | source-verified |
| Treat (mastitis) | `manage_dairy action=treat_mastitis` | `VET_VISIT_FEE_CENTS` 8,000 | Milk discard ticks | Clears cases, lowers SCC | Withdrawal remains | Phase once key | `src/farmbench/tools/registry/animal-care.ts` mastitis branch | source-verified |
| Clean sprayer | `manage_sprayer action:clean` | 4,000c + water; owner/crew labour per catalog | none | Clears that machine's residue and map | Other machines' field debit remains | No once key; a second clean of a clean machine charges again (L-05) | `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer` | source-verified |
| Repair (dealer) | `repair_machine vendor=dealer` | Quote `full basis × condition/100 × gain/100` | 2-4 days + parts delay, −1 express | Condition gain, clamped 0..100 | Hours/age + 25% haircut | `repair:<machine>:<job>` | `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents`, `#repairValueGainCents`, `#repairNetNavCents` (M-03) | source-verified |
| Repair (yard) | `repair_machine vendor=yard` | Half the dealer quote + one `spare-parts` lot + 4 crew hours | One day shorter | Same condition gain | Same residual | Same once key | `src/farmbench/engine/machinery.ts#machineRepairQuote` | source-verified |
| Shop | `manage_shop action:open/complete` | Charge at open, 4 bay hours | Parts lead + repair days | `conditionGain ≤ 20` at completion | Same residual | Job `complete` flag | `src/farmbench/engine/shop.ts#openRepairJob`, `#completeRepairJob` (M-04) | source-verified |
| Dry | `manage_storage action:dry_batch` | Fee + fuel + dry-matter shrink | Dryer hours | Lower moisture and grade cap lifted | Heat damage; wet history deleted | `dryerBatchFeeOnceKey`, `dryerBatchOnceKey` | `src/farmbench/engine/drying.ts#dryGrainLot` | source-verified |
| Replant | `plant_field` after a failed stand | Seed + work-order costs | Growing window | New stand at today's fitness | Lost window, history, pest carryover | Order keyed by id | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` | source-verified |
| Cull | `cull_livestock` / `send_to_processing` | Transport/fees per outlet | Pickup slots | Removes head and proportional value | Replacement inherits stamps | Movement + sale keys | `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` | source-verified |
| Remove block | `remove_perennial_block` | Owner hours; salvage cash back | none | Releases structure NAV as cash | Disease history, replant pressure | Lien guard; same-year charge | `src/farmbench/engine/perennial-blocks.ts#removeBlock` | source-verified |
| Dispose | `manage_predation action:dispose` | Render 1,800 / compost 400 / bury 600 | none | Ends a dead-stock duty for one carcass | Liability history remains | One care task per call | `src/farmbench/engine/predation.ts#chooseDisposalMethod`, `#DISPOSAL_METHODS` | source-verified |
| Dispose refused lot | forced-sale disposal path | 2,500c floor to 50,000c cap | none | Removes the lot | Once key retained | `refused-lot-disposal:<lot>` | `src/farmbench/engine/food-safety.ts#disposeRefusedLot` | source-verified |
| Honey residue | `clear_honey_residue` | 0 cents by itself | none | Clears the residue branch | Withdrawal still enforced | No once key needed (single flag) | `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation` (M-01, L-01) | source-verified |
| Residue failure | none | none | none | none | Permanent (H-01) | n/a | `src/farmbench/tools/registry/food-safety-residue-lab.ts#runResidueTest`; markets sale branch | source-verified |

## Repair economics (M-03)

For a machine with full-condition value `V`, condition `c` and gain `g`:

- charged quote = `V × c/100 × g/100`
- NAV gain = `0.75 × V × g/100` (realistic resale at `c+g` minus at `c`, ignoring hours)

`repairNetNavCents = V × g/100 × (0.75 − c/100)`, which is positive for every `c < 75`. Repairing a 20%-condition machine adds far more NAV than it costs. This contradicts `lat.md/machinery-labor.md`'s claim that repair quotes scale from the stable full-condition basis "so repairing a low-condition machine cannot compound NAV" (committed-artifact).

## Verdict detail

- Bounded gain everywhere else: withdrawal still blocks sale after a cure; a repaired machine keeps its higher hours and the used haircut; a dried lot is priced at its persisted post-dry grade; culling cannot mint (`valueRemoved + remaining === startingValue` enforced); block salvage cannot exceed the carried NAV basis.
- Retries cannot double-charge the repair, drying, custom-work or prevented-planting paths (once keys). Retries can double-charge sprayer cleanout and waste collection (L-04, L-05).
