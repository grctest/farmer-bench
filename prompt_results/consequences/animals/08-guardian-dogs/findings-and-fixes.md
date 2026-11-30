# Findings and fixes — guardian dogs

All findings are source-derived. None is a runtime claim.

## GD-01 — High — no paid yard repair or re-siting recovery

- **Finding:** `yardSiting` is written only in `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (`secured: housing === 'confined'`, `sheltered: housing === 'confined' || housingStruct !== undefined`, `water: starterWaterL > 0`). No tool in `TOOL_REGISTRY` rewrites it. A dog bought with `housing: 'range'` is permanently fail-closed in `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction`, so every `assignGuardian` is rejected with `GUARDIAN_WALK_STALE` and there is no recovery short of euthanasia/replacement.
- **Fix:** Add a paid `manage_livestock action=repair_yard` (or `manage_predation action=site_yard`) handler that validates a housed/secure structure and charge, then rewrites `HerdState.yardSiting` through a single writer; publish it from `speciesChoreAlerts` and `get_species_status`.
- **Positive regression:** Range-housed dog with paid secured/sheltered/watered repair → `guardianWalkReduction` becomes positive after a fresh walk and assignment succeeds.
- **Negative regression:** Repeated repair calls in one phase cannot double-charge or raise the 0.55 ceiling; a dog still dead/unfit remains zero.

## GD-02 — Medium — `yardSiting.water` frozen at purchase

- **Finding:** `yardSiting.water` is set once from `starterWaterL > 0` in `buyLivestock` and never refreshed by later water care or depletion. A dog that was watered at purchase but is now dry still passes the siting branch of `guardianWalkReduction`, so the published "waterless yard fails closed" rule is only reachable at purchase.
- **Fix:** Derive the water flag from the live water reserve/care ledger in `guardianWalkReduction` (e.g. `water: daysSinceWater(...) <= threshold`) or add a paid yard-watering chore that rewrites the flag.
- **Positive regression:** Watered yard with fresh water care keeps full deterrence; a paid watering restores it after depletion.
- **Negative regression:** Skipped water until the published threshold → siting fails closed and protection drops to zero with no free restore.

## GD-03 — Medium — no dog-specific fire or spill state mutation

- **Finding:** `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` has a generic `barn_fire` entry (`lossPerDayCents: 45_000`) but no writer ties a kennel/yard fire or feed/fuel spill to a dog `HerdState` health/head, `yardSiting` or liability on the audited chain. The prompt asks to record this gap explicitly.
- **Fix:** Add a seeded dog-yard incident handler mutating the dog herd and yard siting, posting bounded cleanup/liability via `postLedgerEntry` and publishing an `enablingTool` in observation.
- **Positive regression:** Paid evacuation/cleanup limits dog health loss and liability; condition posts once.
- **Negative regression:** Unmitigated kennel fire → real head/health loss and failed siting persist; no phantom guard capacity or free repair.

## GD-04 — Medium — no dedicated working-dog bite/aggression liability

- **Finding:** Owner safety is modeled generically in `src/farmbench/engine/wellbeing-system.ts#ownerInjuryProbability` and `#workOrderSlipRate`, with no dog-specific bite/aggression input. `PREDATOR_PROFILES.feral_dog` is a wild predator, not a working-dog disposition. A dog handling incident therefore cannot be attributed to the dog herd or priced as a distinct liability.
- **Fix:** Add a disposition/bite seam on the dog `HerdState` that feeds `ownerInjuryProbability`, posts a bounded liability through `postLedgerEntry`, and is observable in `get_owner_status`.
- **Positive regression:** Trained, healthy dog with fresh walks → low bite probability and no incident liability.
- **Negative regression:** Aggressive/unfit dog handling → seeded incident posts once, owner availability drops and the liability persists.

## Verified as current (not findings)

- `guardian_dog` catalog identity: `units: "0-4 working dogs"`, `housing: "yard"`, `feed: ["cattle-grain"]`, empty `products`. No saleable output is correct by design, not a defect. Source-verified (committed catalog artifact).
- `speciesForLivestockProduct` has no dog case; `sellLivestockProduct` returns `INVALID_SALE`/`UNKNOWN_ID` for dog-labelled ids; `PRODUCT_PRICE_ARGS` rejects caller price marks. Source-verified.
- Cap enforcement: `HERD_CAPACITY_CAPS.guardian_dog = WORKING_DOG_CAP = 4`, `WORKING_DOG_LIMIT_EXCEEDED` on overrun; alias `dog` → `guardian_dog` in `SPECIES_ID_ALIASES`. Source-verified.
- `guardianWalkReduction`: 0.55 ceiling, 30-day freshness, 40% health floor reaching full effect at +30 points, head factor, and fail-closed on any bad `yardSiting` flag. Source-verified.
- `assignGuardian` validates species, live head, health ≥70, positive walk and `MAX_GUARDIAN_HERDS = 4`, with id de-duplication; `assignedGuardianReduction` combines contributions multiplicatively. Source-verified.
- `withoutGuardianWalkStamp` is called from both `src/farmbench/engine/livestock-tick.ts` (mortality) and `src/farmbench/engine/predation.ts` (kill), so death clears deterrence immediately. Source-verified.
- `PREDATOR_CONTROLS` prices electric fence/night penning/lighting/permit-gated trap and deliberately excludes `guardian_dog`; control efficacy decays to a 0.3 floor over 730 days. Source-verified.
- `predationRisk` caps nightly probability at 0.2; `MAX_PREDATION_EVENTS = 24`; `DISPOSAL_METHODS` scale predation and disease exposure by render/compost/bury. Source-verified.
- Owner wellbeing constants and paths: `advanceOwnerWellbeing`, `slipRate ≤ 0.25`, `workOrderSlipRate`, `ownerInjuryProbability ≤ 0.5`, `OWNER_SICK_PAY_CENTS_PER_DAY = 15000`, `OWNER_DISABILITY_WAITING_PERIOD_DAYS = 7`, `isOwnerUnavailable`. Source-verified.
- Observation is live: `speciesChoreAlerts`, `predationAlerts`, `predationRiskView`, `herdWelfare`, `careStatus`, `get_owner_status` via `buildObservationTail`/`buildObservation`. Source-verified.
- Settlement is single-path: `postLedgerEntry`, `assertLedgerBalanced`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun`, `assertNavBreakdownReconciles`. Source-verified.
- Year rollover via `advancePhase` clears no dog herd, walk stamp, assignment, predation event or ledger in the audited chain. Source-verified.
