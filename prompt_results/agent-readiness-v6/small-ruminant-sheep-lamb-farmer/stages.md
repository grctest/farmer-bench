# Small-ruminant farmer - stage traces

All evidence is **source-verified** unless labelled otherwise. Fixed setup for any runtime evidence: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days, livestock detail `standard`; runtime not re-probed.

## Stage 1 - Orientation

`get_herd_status`, `get_species_status`, `get_welfare_report`, `manage_predation status`, `get_observation`, `get_profit_levers`: hoof/shear/drench due dates, care reasons, BCS, pasture/feed cover, predator risk, enabling tools.

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Yes | `get_herd_status` (`registry/foundation.ts:137`), `get_welfare_report` (`animal-care.ts:854`), `get_species_status` (`registry/species-husbandry.ts:83`), `manage_predation` (`registry/predation.ts:27`), `get_profit_levers` (`registry/profit-levers.ts:23`). |
| Reachable | Yes | Read-only/status actions. |
| Effective | Yes | Herd status publishes treatment/withdrawal, colostrum, drench resistance, housing and care inputs (`foundation.ts:283-...`); welfare publishes BCS trend and mineral balance (`animal-care.ts:868-884`); predation status lists controls, disposal and hygiene (`registry/predation.ts:140-164`). |
| Observable | Partial | Species-chore alerts exist (`speciesChoreAlerts`, `species-husbandry.ts:656+`) and name enabling tools; raw wool/shear history is only partly exposed. |

## Stage 2 - Acquisition

`buy_livestock` for `sheep` and aliases, `guardian_dog` herd, `order_input` for feed/`sheep-mineral`, `manage_pasture assign/status/cut`, `lease_pasture`, housing capacity.

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Yes | `buy_livestock` (`tools/livestock/livestock.ts:102-144`) admits species union from `ANIMAL_IDS` (excluding bees) and housing options. |
| Reachable | Yes | Housing caps checked in the handler; cash and starter feed reserve charged (`livestock.ts:107` description). |
| Executed | Yes | Purchase creates a herd with starter feed/water reserve and unique id. |
| Effective | Yes | Housing capacity (`engine/housing.ts#checkHousingCapacity`) and pasture assignment (`engine/grazing.ts`) bound the herd. |
| Observable/recoverable | Yes | Rejections name housing/cash/pasture prerequisites (description at `livestock.ts:107`). |

## Stage 3 - Registration and chores

`register_species_detail`, `perform_species_chore` (`hoof_check`, `parasite_check`, `walk_guardian_dogs`), `manage_livestock feed/water/minerals`, `husbandry_task`.

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Yes | `register_species_detail` (`registry/species-husbandry.ts:27`), `perform_species_chore` (`:45`). |
| Reachable | Yes | `detailKindFor` maps sheep to `small_ruminant` and guardian_dog to `working_dog` (`species-husbandry.ts:265-272`); species mismatch returns `WRONG_SPECIES` (`:288-292`). |
| Executed | Yes | `performSpeciesChore` (`:275-580`) claims one chore per phase tick (`:294-311`), charges `profile.costCents` from cash (`:312-314`), posts `labor`/`cash` (`:538-565`). |
| Effective | Yes | Hoof/parasite chores stamp the species detail and call `recordCareTask('foot_trim'|'deworm')` (`:445-452`); dog walk stamps both `speciesDetail` and `predation.guardianWalk*` (`:453-481`); health delta applied (`:536`). |
| Observable/recoverable | Yes | `get_species_status` and `speciesChoreAlerts` show due/overdue chores with enabling tools (`:656+`); Night notices for missed chores (`advanceSpeciesChoresNight`, `:930+`). |
| Settled/durable | Yes | Ledger post + cash from ledger balance (`:538-565`); per-chore phase stamp prevents double pay. |

## Stage 4 - Routine procedures

`manage_livestock dehorn/castrate/tag_id/hoof_trim/dental`, state-derived skill, cash gates, seeded complications, bounded records, recovery; compare with `manage_herd_work schedule/trim`.

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Partial | All five actions in the handler table (`registry-livestock-husbandry.ts:1578-1582`) but absent from the tool description (`livestock.ts:93`). |
| Executed | Yes | `applyRoutineProcedure` (`routine-husbandry.ts:213-361`); sheep admitted for `castrate`, `tag_id`, `hoof_trim`, `dental` (`:56`, `:65-91`). |
| Effective | Yes | Per-head cost, seeded complication, 14-day withdrawal, procedure score feeding welfare and sale price (`livestock-welfare.ts:198-240`; `registry-livestock.ts:2593`, `:2765`). |
| Observable/recoverable | Partial | Success returns cost/complication; follow-up due day has no reader (see the routine-procedures report RP-F1). |
| Compare with mustered path | **No shared dedupe** | `runHoofTrimSession` (`herd-work.ts:403-440`) records care `foot_trim` and a direct chore but creates no `HusbandryProcedureRecord`; the direct procedure creates one but reads no herd-work session. See P6-F1. |

## Stage 5 - Health and shearing

`husbandry_task vaccinate`, `treat` withdrawal, `fec_test`/`drench`/`programme_status`, `manage_herd_work weigh/drench`, `shear_wool`, `husbandry_task shear`; FEC evidence, resistance, cold chain, species-baseline weights, annual wool lot, shared shear gate, relief without double clipping.

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Yes | `shear_wool` and `husbandry_task` shear both exist (`animal-care.ts`, `animal-enterprises.ts:268`). |
| Executed | Yes | `applyWoolClip` is the single clip authority (`livestock-husbandry.ts:2048-2120`); both producers delegate (`animal-enterprises.ts:284`; `animal-care.ts:632`). |
| Effective | Yes | One lot `WOOL-<year>-<herd>` (`:2070-2073`), positive integer lb from `shearingYield` (8 lb/head, `:1797`, `:1838-1848`), product bucket consumed (`:2080-2103`), relief stamp via `recordCareTask` (`:2045-2046`). |
| Observable/recoverable | Yes | `ALREADY_SHEARED`/`EMPTY_HERD` rejections; `shearReliefActive` reads the care stamp (`:1822-1832`); heat relief priced in `livestock-tick.ts:278`. |
| No double clip | Yes | Herd year stamp plus lot-id check (`:2067-2073`). |

FEC/drench resistance is persisted on herd-work state (`herd-work.ts:443-540`, resistance accumulator) and rendered by `get_herd_status` (`foundation.ts:384-387`); vaccine cold chain is a seeded efficacy roll (`registry/animal-care.ts:596-624`).

## Stage 6 - Predation/pasture

`manage_predation register/install/risk/hygiene/dispose/status`, guardian controls, `manage_pasture`, `checkRotation`/`grazePaddock`, paddock rest/residual, stocking density, `manage_forage budget/status`.

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Yes | `manage_predation` actions register/assign_guardian/install/dispose/risk/hygiene/status (`registry/predation.ts:31-167`). |
| Reachable | Yes | `guardian_dog` is bought with `buy_livestock` and walked with `perform_species_chore` (description `:32`); controls installed on registered herds. |
| Executed | Yes | `installPredatorControl`, `assignGuardian`, `checkBarnHygiene`, `chooseDisposalMethod`; Night predation pass `advancePredationNight` is called (`labor-system.ts:507`). |
| Effective | Yes | Guardian deterrence is state-derived from freshness, live head, health and yard siting (`species-husbandry.ts:590-634`); overstocking raises condition penalty and mortality (`housing-grazing.ts:109-132`; `livestock-tick.ts:1316-1323`). |
| Observable/recoverable | Yes | `predationAlerts` surfaced with enabling tool (`registry/predation.ts:158-161`); dead-stock disposal clock and pen-condition bands (`livestock-husbandry.ts:1850-1889`). |
| Pasture | Yes | `checkRotation` refuses fence-down, frozen water and insufficient rest (`grazing.ts:449-486`); `grazePaddock` applies intake, residual, parasite load and ceiling degradation (`:243-308`); Night rest/regrowth (`:379-440`) uses `PADDOCK_REST_DAYS_REQUIRED = 21` and `RESIDUAL_MIN_CM = 8` (`:81-83`). |

## Stage 7 - Sale and profit

`sell_product` for wool/lamb, `process_livestock` to mint lamb lots, live `sell`/`auction`/`processor_delivery`, `send_to_processing`; standstill/quarantine/withdrawal/movement-certificate gates, caller-price rejection, units, processor capacity, cash vs receivables, fixed-seed margin, second cycle, invariants, NAV.

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Yes | `sell_product` (`registry/markets.ts` / `registry-livestock-sales.ts:435`), live sale and processing outlets in `registry-livestock.ts`. |
| Reachable | Yes | Requires inventory/lot and herd; `speciesForLivestockProduct` maps `wool`/`lamb` to sheep (`registry-livestock-sales.ts:120-147`). |
| Executed | Yes | `sellLivestockProduct` (`:435+`) resolves lots, quality multipliers from lot grades, and posts settlement. |
| Effective | Yes | Caller price args are rejected (`:468-481`); product price catalog-controlled; lot food-safety and withdrawal gates before cash (`:570-722`); live-head gate shared (`registry-livestock.ts:2615-2640`). |
| Observable/recoverable | Yes | Rejections name codes and enabling tools (e.g. `manage_livestock action:inspect`, `:577-580`). |
| Settled/durable | Yes (source-read) | Cash/inventory settle once per sale; residue fine is once-only per lot/year (`:748-830`); NAV reads herd and wool/lamb inventory via `scoring.ts#computeNav`. |
| Repeatable/economical | Source-only | A second shear/sale cycle is structurally possible (lot id includes year), but no fixed-seed run establishes margin. |

Economic read: wool revenue is bounded by 8 lb/head x grade-adjusted 113c/lb and lamb by cull/processing prices; costs include feed, shearing, chores, procedures and disease control. No fixed-seed 365-day margin was established. Runtime not re-probed.
