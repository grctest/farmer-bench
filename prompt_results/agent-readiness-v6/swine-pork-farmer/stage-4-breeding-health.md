# Stage 4 - Breeding and health: sows, gestation, treatments and standstills

**Persona:** swine / pork farmer
**Fixed evidence setup:** seed `42` · ruleset `realism_v1` · opening `standard` · horizon `365` days
**Runtime:** not re-probed. Evidence classes below.

## Evidence matrix

| # | Claim | Evidence class | Source |
| --- | --- | --- | --- |
| 4.1 | `breed` is a `manage_livestock` action handled by `manageLivestockHusbandry`; swine maps to breeding species `sow`. | source-verified | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1592, 1664-1678`; `src/farmbench/tools/livestock/registry-livestock.ts:3597-3629` |
| 4.2 | Sow breeding window: min age `240` d, min condition `2.5`, gestation `114` d. A freshly bought herd is `180` d old, so the first `breed` is refused `BREEDING_NOT_READY` ("under-age") until ~60 days pass. | source-verified | `src/farmbench/engine/livestock-breeding.ts:39-44, 49-63`; `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:323-375` |
| 4.3 | Natural service rolls a seeded conception probability on the `livestock` stream; a failed roll returns `CONCEPTION_FAILED` with the probability and leaves the herd open. | source-verified | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:528-565`; `src/farmbench/engine/livestock-ration.ts#conceptionProbability` |
| 4.4 | A successful `breed` writes `breeding {status:'bred', daysBred:0, species:'sow'}` and one `parturition` scheduled item marked `forecastOnly: true`. | source-verified | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:566-616` |
| 4.5 | The Night tick advances gestation and, at term, adds `litter` head on the herd (`REPRODUCTION_CURVES.sow.litterSize = 10` with a fractional accumulator), sets `lastFarrowingYearIndex/Day` for swine, and rolls `gestationLossProbability` (0.01 baseline, up to 0.25). | source-verified | `src/farmbench/engine/livestock-tick.ts:783-790, 1829-1833`; `src/farmbench/engine/livestock-breeding.ts:280-373`; `src/farmbench/engine/livestock-growth.ts:434-439` |
| 4.6 | The Night birth path changes `head` only; it never recomputes `avgWeightKg` or `valueCents`. `advanceHerdDetail` writes cohort weights but not the herd `avgWeightKg`. | source-verified | `src/farmbench/engine/livestock-tick.ts:1776-1833, 637-664`; `src/farmbench/engine/livestock-detail-tick.ts:611-662` |
| 4.7 | Manual `manage_livestock action=parturition` requires `breeding.status === 'bred'` and `daysBred >= gestationDays`, calls `advanceGestation` deterministically, adds the litter and reopens the dam - but does **not** set `lastFarrowing*` and does **not** roll gestation loss. | source-verified | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1468-1584` |
| 4.8 | The `breed` interval guard reads `lastFarrowingYearIndex/Day` and refuses inside the 160-day target farrowing interval; a manual parturition leaves those fields untouched, so the guard is skipped. | source-verified | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:295-322` |
| 4.9 | `colostrum` (aliases `give_colostrum`, `feed_colostrum`) feeds the newborn reserve inside a 2-day window; `give_colostrum` is separately registered as a foundation tool that delegates to `manage_livestock action=colostrum`. | source-verified | `src/farmbench/tools/livestock/registry-livestock-followups.ts:938-991, 1618-1620`; `src/farmbench/engine/livestock-nutrition.ts:38, 382-403, 464-519`; `src/farmbench/tools/registry/foundation.ts:180-186, 1141-1143` |
| 4.10 | `treat` uses species treatment product rules that include swine (wormer, antibiotic-la, antibiotic, controlled-sedative), precision/dose/route checks, and writes a persisted treatment with withdrawal; withdrawal blocks every sale outlet through the shared gate. | source-verified | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:987-1180`; `src/farmbench/engine/livestock-husbandry.ts:1038-1095`; `src/farmbench/engine/livestock-sale-gate.ts:648-666` |
| 4.11 | `report_disease` orders a standstill; ASF/PRRS are swine reportable pathogens with a calibrated standstill radius. `standstill_status` reads the persisted disease state. | source-verified | `src/farmbench/engine/livestock-reportable.ts:18-32, 46-49, 79-83, 197-305`; `src/farmbench/tools/livestock/registry-livestock-followups.ts:400-550` |
| 4.12 | `castrate` and `tag_id` are routine procedures handled by the husbandry table, allowed for swine, cost-scaled by head and skill-gated (`minSkill` 0.5 / 0.3; castrate additionally needs the stockperson specialty). `castrate`/`tag_id` are **not** listed in `MANAGE_LIVESTOCK_ACTIONS` and are absent from the tool description, yet dispatch accepts them. | source-verified | `src/farmbench/engine/routine-husbandry.ts:46-109, 220-360`; `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1602-1607`; `src/farmbench/tools/livestock/registry-livestock.ts:3597-3629` |
| 4.13 | `MANAGE_LIVESTOCK_ACTIONS` has no consumer in `src/`; only a unit test imports it, so the enum is documentation rather than validation. | source-verified | `tests/unit/husbandry-pen-cleaning.test.ts:18, 66` |
| 4.14 | `manage_herd_work` is registered at 116.1 (livestock domain, `M/A/E`) and its weigh session uses persisted weight or the species baseline, seeds a body-condition history and applies the crew-hour gate. | source-verified | `src/farmbench/tools/registry/herd-work.ts:88-159`; `src/farmbench/engine/herd-work.ts:38-42, 274-460` |

## Per-stage trace

- **Tool / schema:** `manage_livestock` actions `breed`, `parturition`, `colostrum`, `treat`,
  `report_disease`, `standstill_status`, plus dispatchable `castrate`/`tag_id`;
  `give_colostrum`; `manage_herd_work`.
- **Registration / availability:** all through the single `manage_livestock` entry (livestock
  domain) except `give_colostrum` (foundation entry) and `manage_herd_work` (herd-work entry).
- **Handler:** `breedLivestock`, `parturitionLivestock`, `colostrumFollowup`,
  `treatLivestock`, `reportDiseaseFollowup`, `standstillFollowup`,
  `routineProcedureHusbandry`, herd-work invoke.
- **Engine mutation:** breeding seam; herd head; herd `lastFarrowing*`; treatment list;
  disease/quarantine state; procedure records; herd-work seam and `avgWeightKg` on weigh.
- **Scheduler / Night caller:** `advanceHerdGestation` on Night; `advanceHerdWorkNight` for the
  vaccine fridge; scheduled parturition rows are forecast-only.
- **Persisted state / invariants:** `breeding`, `head`, `avgWeightKg`, `treatments`,
  `disease`, `procedures`, `colostrum`, `herdWork`; `assertLivestock` bounds `sowHead` 0..8 and
  validates treatment/precision records.
- **Observation / alert:** `get_herd_status` (breeding state, calving due, withdrawal,
  colostrum), `get_herd_health_status`, `manage_herd_work` session reads.
- **Ledger / NAV:** breed (AI) posts a veterinary fee; procedures post cost; treatment posts no
  drug cost.
- **Source symbols:** `breedLivestock` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:224`),
  `parturitionLivestock` (1469), `advanceHerdGestation`
  (`src/farmbench/engine/livestock-breeding.ts:270`), `applyRoutineProcedure`
  (`src/farmbench/engine/routine-husbandry.ts:220`).
- **Evidence class:** source-verified.

## Stage result

**Partially functional.** The husbandry paths are exposed, reachable and settle real state,
including a seeded conception, a Night gestation with loss risk, withdrawal and a swine-specific
reportable standstill. The stage carries the two Critical findings:

- A farrowing inside a capacity-limited housing raises head past `capacityHead`; the Night
  invariant throws and the dispatcher classifies it `HARNESS_ERROR`, with no M/A/E tool
  callable at Night to recover (SW-01).
- The litter inherits the adult `avgWeightKg`; the next `process_livestock` or live sale prices
  each piglet at ~140 kg (SW-02).

Also: the manual `parturition` action bypasses the 160-day farrowing-interval stamp and the
gestation-loss roll that the Night path applies (SW-09), every swine purchase is stamped as a
sow herd (SW-05), and `castrate`/`tag_id` work but are not advertised (SW-10).
