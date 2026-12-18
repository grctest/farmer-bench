# Verification, evidence and probe design - guardian dog

## Basis of this audit

| Item | Value |
|---|---|
| Evidence basis | Source-first read of current `src/`, `lat.md/` and committed artifacts. |
| Runtime execution | **None.** No test suite, check chain, public-dispatcher probe or live model provider was run. |
| Fixed-seed persona record (for any arithmetic) | seed `3` (the committed reference/lens seed), ruleset `realism_v1`, livestock detail `individual`, canonical opening, 365-day horizon, four phases/day. |
| Repository state | `/workspace/farmer-bench`, read-only for this audit. No source, test, catalog, config or `lat.md/` file was modified. |
| Instructions file | The parent-named `/tmp/opencode/plan-prompt-instructions.md` was **not present** in this environment; the assigned prompt file's embedded instructions were followed instead. |

## Evidence classes

| Class | Use in this folder |
|---|---|
| **source-verified** | Read in the current `src/` tree during this audit. |
| **committed-artifact** | Committed test, doc or reference JSON. Dated evidence; does not prove today's runtime behaves identically. |
| **historical** | Prior audit reports / Changelog. Only for finding-ID continuity. |
| **runtime-probed** | **None.** Every stage document is marked accordingly. |

## What was checked from source

- Catalog identity and schema: `catalog/data/animals/animals.json`, `catalog/schemas.ts#ANIMAL_IDS`, `catalog/animals.ts#parseAnimalCatalog`.
- Capacity: `livestock-constants.ts#WORKING_DOG_CAP`/`#HERD_HOUSING_CAPS`, `registry-livestock-sales.ts#HERD_CAPACITY_CAPS`/`#buyLivestock`.
- Ration/growth/breeding absence: `livestock-ration.ts#SPECIES_RATIONS`, `livestock-growth.ts#SPECIES_GROWTH_CURVES`, `livestock-breeding.ts#BREEDING_WINDOWS`.
- Chores and siting: `species-husbandry.ts` (`SPECIES_CHORES`, `performSpeciesChore`, `guardianWalkReduction`, `withoutGuardianWalkStamp`, `speciesChoreAlerts`, `advanceSpeciesChoresNight`), `care.ts#CARE_TASK_SPECS`.
- Predation: `predation.ts` (`predationRisk`, `assignedGuardianReduction`, `assignGuardian`, `advancePredationNight`, `installPredatorControl`, `predationProtectionEffect`, `predationRiskView`, `predationRecoveryPath`, `predationIntroductionMultiplier`).
- Tick and health: `livestock-tick.ts` (`advanceHerdForTick`, `thermalReserveForHerd`, `finalizeHerdTick`), `livestock-tick-helpers.ts` (`herdSufficiency`, `settleMortality`), `livestock.ts#updateLivestock`, `livestock-health.ts`, `livestock-disease.ts`, `livestock-welfare.ts`.
- Sale/product outlets: `livestock-sale-gate.ts#livestockSaleGate`, `livestock-processing.ts#processorDeliveryAcceptance`, `animal-enterprises.ts#CULL_PRODUCT_BY_SPECIES`, `registry-livestock.ts#sellLivestock`/`#removeManureLivestock`, `registry-livestock-depth.ts#auctionBookValueCentsPerHead`, `animal-care.ts` (`cull_livestock`, `process_livestock`, `husbandry_task`), `markets.ts#send_to_processing`.
- Manure: `grazing.ts#manureHandlingEconomics`/`#penManureKgPerDay`/`#DAILY_MANURE_KG_PER_HEAD`, `manure-application.ts`, `manure-storage.ts`.
- Plumbing and invariants: `tools/tool-codes.ts`, `runner/dispatcher.ts` (result-code gate), `state/invariants.ts#assertStateInvariants`, `state/invariants-livestock.ts#assertLivestock`/`#assertPredationState`, `scoring.ts#scoreFarmRun`/`#computeNav`, `zone-observability.ts#livestockNavValueCents`, `livestock-value.ts`.
- Night wiring: `labor-system.ts#runNightDomainPasses`, `finance-system.ts` manure-storage call.

## Committed artifacts consulted

- `tests/unit/entity-readiness/animals-guardian-dog.test.ts` - registers **both** the sheep and the dog before walking; buys 4 dogs into **one** herd; asserts 0.55 ceiling, cap, siting, no installable `guardian_dog` control.
- `tests/unit/engine/predation.test.ts` - a dog herd is constructed with a predation seam for `assignGuardian`; one dog protects one herd.
- `tests/care-welfare-evidence.test.ts` - `guardianWalkReduction` = 0.55 with a stamped seam.
- `tests/unit/v6-domain-night.test.ts` - legacy `guardian_dog` control id.
- `docs/reference/scripted-year-baseline.json` - `seasonal-predation-farmer` lens, seed 3, NAV delta 418,333c, `pass: true` (not dog-specific).
- `lat.md/livestock-systems.md#Predation and barn hygiene`, `#Species-specific husbandry`, `lat.md/livestock.md#Herds`.

## What was not verified (and why)

| Area | Status |
|---|---|
| 0-vs-1-vs-4-dog `predationRisk` and realized losses over 365 days | **Not run.** No dispatcher probe was authorized; source reasoning only. |
| Auction cash-out on a dog | **Not run.** Source-derived arithmetic (GD-10). |
| `remove_manure` harness error | **Not run.** Source-derived from the `TypeError` path (GD-12). |
| `GUARDIAN_*` harness error | **Not run.** Source-derived from `isKnownToolCode` (GD-11). |
| Second-cycle repeatability, year boundary, snapshot/restore | **Not run.** No persistence probe. |
| Economic profitability of protection | **Not established.** No fixed-seed run. |

## Probe designs (for an authorized future run)

All designs use seed `3`, `realism_v1`, `individual` detail, canonical opening, 365 days, and the public dispatcher only. They are recorded here, not executed.

### P1 - Guardian risk comparison (stage 12)

1. Create a run; buy a sheep herd (8 head) and one guardian dog.
2. `manage_predation action=register herdId=<sheep>` and `action=register herdId=<dog>`.
3. `perform_species_chore choreId=walk_guardian_dogs herdId=<dog>`.
4. Read `manage_predation action=risk` before and after `assign_guardian`.
5. Repeat with 4 dogs in one herd and (if reachable) 4 separate dog herds.

Expected from source: risk falls by 55% after one dog; 4 dogs in one herd fall by the same 55% (GD-14), not 96%.

### P2 - Realized-loss comparison (stage 12)

Same setup, but advance a full 365 days twice from the same seed: once with 0 dogs and once with 1 walked/assigned dog. Compare `PREDATION_EVENT` counts, head loss, and the ledger write-offs in the protected herd. Expected direction: fewer events and smaller write-off with the dog; magnitude is binomial and must be reported with the seed.

### P3 - Auction cash-out (stage 9, GD-10)

1. Buy 1 dog (40,000c), advance past the 6-day arrival standstill.
2. Record cash and the dog's `valueCents`.
3. `manage_livestock action=auction herdId=<dog> headCount=1`.
4. Record cash, the dog's removal and the ledger rows.

Expected from source: cash rises by roughly 44,000-51,000c and `livestock_sales` receives a margin over book. A correct implementation would refuse the action.

### P4 - Manure removal (stage 10, GD-12)

1. Buy a dog, advance one day so `manureKg > 0`.
2. `manage_livestock action=remove_manure herdId=<dog>`.

Expected from source today: `HARNESS_ERROR`. Expected after fix: `OK` with a handling cost and lower `manureKg`.

### P5 - Assignment refusals (stage 7/11, GD-11)

1. Buy a dog (no registration) and call `assign_guardian`.
2. Buy and register a dog, never walk it, call `assign_guardian`.
3. Set the dog `head: 0`, call `assign_guardian`.

Expected from source today: `HARNESS_ERROR` for each. Expected after fix: `GUARDIAN_WALK_STALE` / `GUARDIAN_NOT_LIVE` as `rejected`.

## Reproducing this audit's source claims

Static commands (read-only), from `/workspace/farmer-bench`:

- `rg -n "guardianWalkYearIndex|guardianWalkDay" src/`
- `rg -n "guardianHerdIds" src/`
- `rg -n "GUARDIAN_" src/farmbench/tools/tool-codes.ts` (currently empty)
- `rg -n "guardian_dog" src/farmbench/engine/grazing.ts src/farmbench/engine/manure-application.ts`
- `rg -n "auctionBookValueCentsPerHead" -A 60 src/farmbench/tools/livestock/registry-livestock-depth.ts`
- `rg -n "DAILY_MANURE_KG_PER_HEAD" -A 12 src/farmbench/engine/grazing.ts`

If runtime verification is later authorized, the closest existing committed harness is `bun test tests/unit/entity-readiness/animals-guardian-dog.test.ts` - deliberately **not** run here.
