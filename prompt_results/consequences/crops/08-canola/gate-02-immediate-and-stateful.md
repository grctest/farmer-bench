# Gate 2 - Immediate and stateful

Verdict: **Functional.** Each canola trigger writes persisted stand, lot, work-order
or ledger state before any notice.

Audit identity: seed 1, standard ruleset, 365-day horizon, full observability,
herd livestock detail, baseline perturbation, standard difficulty, pragmatist
stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `spray_field`, `manage_bees`, `manage_storage`, `sell_spot`, `settle_specialty_contract` |
| Registration and availability predicate | standard crop tools |
| Handler | `crop-completion.ts#applyPlantCompletion`; `crop-completion-harvest.ts#applyHarvestCompletion` |
| Engine mutation | stand created with `yieldPotentialPerAcre` scaled by 0.65 final stand and late-date fitness; `crustLossPct`; lot `bu` with moisture/grade/value; wet-holding clock; `storageQuality` |
| Scheduler/Night caller | `scheduler/index.ts#runScheduler`; `market-system.ts` Night |
| Persisted state | `fields[].cropStand`, `inventory[]`, `ledger.postings`, `fieldHistory` |
| Observation/alert | crust, shatter, wet-limit, silo-heating, planting-window |
| Recovery action | replant, spray, dry/aerate, dispose |
| Buyer/disposal gate | `settledLotPriceCents`; `specialtyIdentityGates` |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav` |
| Source symbols | `phenology.ts#createCropStand`; `crop-completion.ts#applyPlantCompletion` (`finalStandFraction` canola branch); `harvest.ts#harvestToInventory`; `market-system.ts` Night shrink block |
| Evidence class | source-verified |

## First persisted mutation

| Trigger | First mutation |
|---|---|
| Plant | `CropStand` with `populationFactor`, `targetPlantsPerAcre` 393,250, `yieldPotentialPerAcre`; history row without yield |
| Crusting | `stand.crustLossPct` and reduced emergence/population |
| Frost | `stage: 'failed'`, `deathCause: 'frost'` |
| No hives | `qualityHistory[].pollinationFactor`; harvest value factor |
| Shatter delay | lot `quantity` reduced by `(1 - canolaShatter/100)` and generic shatter factor; grade ceiling `US No. 2` at >=20% |
| Damp bin | `wetHoldingHours`; Night reduces `quantity`/`valueCents`/grade and posts storage/heating loss |
| Sale | lot decrement and balanced ledger |

No caller label was found that can set a canola grade above the lot-carried truth in
`settledLotPriceCents`.
