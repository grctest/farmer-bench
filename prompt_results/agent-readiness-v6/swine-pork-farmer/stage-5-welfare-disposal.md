# Stage 5 - Welfare, housing and disposal

Tools: `get_welfare_report`, `track_condition`, housing tools,
`manage_predation`, `manage_livestock` `shelter` / `microclimate`,
`clean_incident`, `remediate_pen`, `remove_manure`.

## Evidence matrix

| Gate | Result | Tool / action | Handler | Engine mutation | Scheduler / Night | Persisted state | Observation | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | Pass | `get_welfare_report` | `animal-care.ts` entry 858 | none (derived) | - | never stored | per-herd and farm score, band, buyer-standard status, premium multiplier, BCS trend | `src/farmbench/tools/registry/animal-care.ts:858-905` | source-verified |
| Effective | Pass | welfare index | `welfareIndex` aggregates capped components: space by density vs cap, 20% of health, dairy SCC, facilities; `welfareBand` steps 85/65/50/30; `welfarePremiumMultiplier` pays at most 8% above the 65 floor | - | - | derived from herd state | band + premium | `src/farmbench/engine/livestock-welfare.ts:24-90,66-72,177-214` | source-verified |
| Effective | Pass | welfare floor | `WELFARE_MINIMUM_STANDARD = 50` is the processor-acceptance and no-discount floor; `processorDeliveryAcceptance` enforces it for `send_to_processing` | - | - | - | `DELIVERY_REJECTED` reasons | `src/farmbench/engine/livestock-constants.ts:7`; `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` | source-verified |
| Reachable | Pass | housing | `create_housing`, `move_herd`; `checkHousingCapacity` is the headroom gate; overstocking prices condition and mortality via `overstockingConditionPenalty` / `overstockingMortalityUplift` | - | Night | housing occupancy, herd `housingId` | `HOUSING_FULL` | `src/farmbench/tools/registry/housing.ts:1095,1108`; `src/farmbench/engine/housing.ts#checkHousingCapacity`; `housing-grazing.ts#overstockingConditionPenalty` | source-verified |
| Reachable | Pass | predation | `manage_predation` actions `register`, `assign_guardian`, `install`, `dispose`, `risk`, `hygiene`, `status` all dispatched | `registerPredation`, `installPredatorControl`, `chooseDisposalMethod`, `checkBarnHygiene`, `predationRiskView` | `advancePredationNight` | `predation` seam, controls, disposal method, bedding/pest counters | status card, `predationAlerts`, risk band | `src/farmbench/tools/registry/predation.ts:27-170`; `src/farmbench/engine/predation.ts` | source-verified |
| Effective | Pass | mortality | `settleMortality` on Night converts mortality shares into integer head loss and a carried debt; Night losses write off book value via `livestockWriteOffEntries` | - | `advanceHerdForTick` | `tickMortalityDebt`, head, value | head count | `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`; `livestock-value.ts#livestockWriteOffEntries` | source-verified |
| Effective | Pass | disposal compounding | `disposalCompoundCharge` compounds undisposed dead stock after `DISPOSAL_COMPOUND_DEADLINE_DAYS = 2` toward a cap with pathogen outbreak risk; preview published on standard runs | - | Night | `disposalCompoundedMovementIds` single-writer set | `disposalCompoundingPreview` | `src/farmbench/engine/livestock-husbandry.ts:1541,1616-1632` | source-verified |
| Executed | Pass | pen recovery | `clean_incident` (per-point charge, bounded history) and `remediate_pen` (3,500-cent round) are paid, once per phase | - | - | incident points, procedure history | data reports residual | `src/farmbench/tools/livestock/registry-livestock.ts#cleanIncidentLivestock`, `#remediatePenLivestock` | source-verified |
| Observable | Pass | care ledger | bedding staleness, heat, fly season and wet bedding penalties reach `herdDiscipline` and care notices | - | Night | bedding stamps | `careOverdueNotice` | `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` | source-verified |
| Repeatable | Pass | second round | hygiene is a paid repeatable round; controls decay to a 0.3 floor over 730 days and must be reinstalled | - | - | control install ticks | risk band moves | `src/farmbench/engine/predation.ts#PREDATOR_CONTROLS` | source-verified |

## Trace notes

- Welfare is derived, never stored: no caller label or grade can create a
  premium. The same index is the processor-acceptance gate, so a welfare label
  is not a sale bypass and a poor score is not only cosmetic.
- Predation is opt-in per herd; unregistered herds keep the fox-raid path
  (`applyFoxRaid`) and care ledger. A guardian dog is bought as a herd, not
  installed as equipment, and is capped at four linked herds.
- The dead-stock disposal clock is fed by death movements from both
  predation and Night mortality, so a killed hog still forces a disposal
  decision.
- No welfare, predation or disposal action was executed; all evidence is
  source reads.
