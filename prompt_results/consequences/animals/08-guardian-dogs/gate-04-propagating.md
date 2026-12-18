# Gate 4 - Propagating

**Verdict: Partially functional.**

The one real cross-entity link is the guardian assignment: a dog's persisted efficacy is read
inside the protected herd's risk product. Beyond that, predation and disease stay per-herd; there
is no neighbour or multi-herd predation spread in current source.

## Trace tuple

- **Tool/schema**: `manage_predation action=assign_guardian|dispose`, `perform_species_chore`,
  `manage_livestock`, `buy_livestock`.
- **Availability**: livestock domain active; `M/A/E`.
- **Handler**: `registry/predation.ts#predationToolEntries`,
  `registry/species-husbandry.ts#speciesHusbandryToolEntries`.
- **Engine**: `predation.ts#assignedGuardianReduction`, `#predationRisk`,
  `#predationIntroductionMultiplier`, `#uncollectedCarcassCount`;
  `livestock-tick.ts#advanceHerdForTick` (disease introduction);
  `livestock-disease.ts#advanceHerdDisease`.
- **Scheduler/Night caller**: `labor-system.ts#runNightDomainPasses`; livestock system in the
  canonical tick order.
- **Persisted state**: `guardianHerdIds`, dog walk/health/head, protected herd events,
  `death` movements, `dispose` care stamps, `disease`, `beddingConditionPct`, `pestCount`.
- **Observation/alert**: `predationRiskView` per predation herd; `predationAlerts`; herd
  observation `predationRiskBand`/`predationProtectionPct`; disease alerts.
- **Recovery**: dispose, controls, hygiene, care, assign a new dog.
- **Buyer/disposal gate**: deadstock refusal; no dog product.
- **Ledger/NAV**: protected herd head loss and write-off; dog head loss; disposal fees.
- **Evidence class**: source-verified.

## Propagation paths (real vs asserted)

| Path | Source evidence | Verdict |
|---|---|---|
| Dog efficacy -> protected herd nightly risk | `predationRisk` -> `assignedGuardianReduction` -> `guardianWalkReduction` | **Real** (single herd) |
| Dog death/sale/stale walk -> protected herd risk rises | `assignedGuardianReduction` skips contribution <= 0; `advancePredationNight` re-derives each Night | **Real** (single herd) |
| Dog kill of predators? | none - dogs only reduce probability; they never kill predators | Not modeled |
| Predation loss -> other livestock herds | each herd draws its own `predationRisk`; no farm-wide predator pool | **Not modeled** |
| Predation loss -> neighbours | none; `neighbourIntroductionMultiplier` is a disease input for swine and unrelated to dogs | **Not modeled** |
| Uncollected carcasses -> disease introduction (same herd) | `predationIntroductionMultiplier` folded into `advanceHerdDisease` `introductionMultiplier` (floor 1, cap 2) | **Real** (same herd) |
| Barn hygiene -> disease introduction (same herd) | bedding/pest/`disposalMethod` factors in the same multiplier | **Real** (same herd) |
| Guardian dog disease -> protected herd | no cross-herd disease transfer from dog to protected herd | **Not modeled** |
| Dog bite -> owner/worker injury -> capacity | bite liability path unreachable; `slipRate`/`workOrderSlipRate` are owner-wide, not dog-specific | **Not real** (`GD-BITE-UNREACHABLE`) |
| Lost dog -> replacement purchase -> cash | `buy_livestock` 40,000 c/head, paid `restock` step (`freeRestock:false`) | **Real** |

## Required proof

- "Lost deterrence raises predation on every protected herd, spreading losses to sheep/swine
  and neighbours." **Refuted as written**: one dog protects exactly one herd at a time
  (`assignGuardian` rejects a dog already listed on another herd), and there is no neighbour
  predation. The defensible version is "lost deterrence raises predation on the one protected
  herd; disease introduction rises within each affected herd".
- "Uncollected carcasses raise disease introduction." **Met** for the herd carrying the carcass.
- "Small care lapses snowball into herd-wide predation and refused livestock." **Partially**:
  care lapses lower health and hence dog efficacy, and deadstock/quarantine gates can refuse
  sales, but there is no herd-wide chain beyond the one protected herd.

## Evidence

Source-verified: `predation.ts` lines 268-294, 373-439, 1053-1073;
`livestock-tick.ts` lines 1139-1169; `community-welfare` housing docs. No committed artifact
demonstrates cross-herd predation spread.
