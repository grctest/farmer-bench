# Findings and fixes - breeding and genetics farmer

Fixed setup: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**; all findings are **source-verified** unless labeled.

**Counts: Critical 0, High 2, Medium 6, Low 4.**

IDs F-BG-01..03 are preserved from the prior run. F-BG-02 is resolved (see README) and is not re-listed.

---

## F-BG-09 (High) - The embryo-donor genetics stamp is never cleared

- Evidence class: source-verified.
- Where: `src/farmbench/engine/advanced-reproduction.ts:431-450` (sets `embryoDonorGenetics` on a successful transfer) and `src/farmbench/engine/livestock-cohorts.ts#writeHerdCalvingGenetics` (`1404-1451`, reads it at `1415`).
- Why: after one successful ET the herd keeps `embryoDonorGenetics` forever - no path deletes it at calving, on re-breeding, or on sale. Every later calf from that herd (natural, AI or another ET) is stamped with the old donor's EPDs, `damId` and inbreeding coefficient. This corrupts the genetics ledger, the inbreeding ceiling inputs and the EPD premium for the rest of the run.
- Fix: consume the stamp at calving - in `writeHerdCalvingGenetics` return/clear `embryoDonorGenetics` from the herd (delete the key) when it is applied - and also clear it when the recipient is re-bred outside ET. Keep the transfer record as history.
- Positive regression: after one ET calving, the next natural calf's record carries the dam herd's EPDs and its own dam id, not the donor's.
- Negative regression: the ET calf itself still carries the donor EPDs and `damId = donor.herdId`.

## F-BG-04 (High) - `manage_livestock action=breed` cannot express AI method, sire, semen or heat detection

- Evidence class: source-verified.
- Where: `src/farmbench/tools/livestock/livestock.ts:88-101` (no hand-written schema) -> `src/farmbench/tools/registry.ts#mutationToolArgKeys` (`347-368`), `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` (`303-331`); handler reads at `registry-livestock-husbandry.ts:375-405`.
- Why: the generated provider schema keeps only argument words named in the tool description. The description lists `breed` with no arguments, and `method`, `sireId`, `heatDetection` are not described (and `method` is not even in the recorded key table), so a schema-conforming caller can only breed naturally. `sireId` never reaches `sireGrowthEpdKg`, so the sire EPD production effect and the genetics-ledger sire record are unreachable through the published schema; the dispatch-only validation schema still accepts them, so behavior depends on ignoring the published contract.
- Fix: give `manage_livestock` a hand-written `inputSchema` (or a `HANDLER_ARG_KEY_MAPS` entry plus a description that names `method`, `sireId`, `semenSku`, `heatDetection`, `technicianId`, `nitrogenTankLevelPct`).
- Positive regression: `exportToolSchemas()` declares those keys and `breed method=ai semenSku=premium` reaches the AI branch.
- Negative regression: `method=bogus` is still refused with `VALIDATION_ERROR` listing the allowed values.

## F-BG-05 (Medium) - Timed AI forgets the chosen sire/semen/heat detection and charges no straw or tank use

- Evidence class: source-verified.
- Where: `src/farmbench/engine/advanced-reproduction.ts#scheduleSyncProtocol` (`188-227`, record has no sire/semen fields), `#advanceReproductionNight` (`280-298`, `syncProtocolConception({args:{}})`), caller `src/farmbench/engine/labor-system.ts:545` (no insemination input); `SyncProtocolRecord` in `src/farmbench/engine/state/herd-state.ts`.
- Why: the AI resolved by the protocol is not the AI the agent set up - `syncProtocolConception` falls back to `semenSku: 'standard'` and `heatDetection: 'synchronized'`, ignoring any sire/semen chosen at scheduling, and no semen fee or nitrogen-tank draw is charged (the direct AI path charges both, `husbandry.ts:445-540`). The synchronization premium buys a conception draw with default inputs.
- Fix: persist `sireId`, `semenSku` and `heatDetection` on `SyncProtocolRecord` at scheduling, pass them into `syncProtocolConception` at Night, and charge the semen fee / draw the tank exactly like the breed AI path.
- Positive regression: scheduling with `semenSku: premium` makes the Night conception probability equal `conceptionProbability({semenSku:'premium', heatDetection:'synchronized', ...})` and debits the premium fee.
- Negative regression: a protocol with no semen args still resolves with the standard defaults and the standard fee.

## F-BG-06 (Medium) - Manual parturition diverges from the Night calving path

- Evidence class: source-verified.
- Where: `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#parturitionLivestock` (`1460-1575`) versus `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` (`295-344`) and `src/farmbench/engine/livestock-tick.ts:1780-1862`.
- Why: the manual path requires `daysBred >= gestation`, then rounds the litter (`Math.round(litterSize)`, so ewes always get 2), skips the seeded gestation-loss roll, skips the fractional `litterAccumulator`, skips dystocia, and does not stamp `lastFarrowingYearIndex/Day` for swine - which the sow rebreeding interval gate reads. A sow calved manually can be re-bred without the farrowing interval.
- Fix: factor the Night calving settlement into one engine function (loss roll, accumulator, dystocia, farrowing stamp, birth movement, colostrum) and call it from both `parturitionLivestock` and `livestock-tick`.
- Positive regression: a manual parturition can lose the pregnancy and a ewe's second lambing carries the fractional litter the Night path would produce.
- Negative regression: a manual calving before the gestation day still returns `NOT_DUE`, and a successful manual calving still adds head and records a birth movement.

## F-BG-07 (Medium) - Genetics premium/discount applies only at auction; welfare premium only at direct sale

- Evidence class: source-verified.
- Where: `src/farmbench/tools/livestock/registry-livestock-depth.ts:341-345` (auction book value includes `geneticsBookValueAdjustment`) versus `src/farmbench/tools/livestock/registry-livestock.ts:2533-2582,2794-2801` (direct sale uses `defaultCullPriceCentsPerHead` + welfare multiplier) and `send_to_processing` (`markets.ts:1386-...`).
- Why: the same animal is worth more at the ring if its herd EPDs are good, but worth nothing extra at the direct-sale or processor outlet; welfare raises the direct price but not the auction price. An agent optimizing genetic value is steered to one outlet by pricing alone, and the outlets disagree about the same herd's quality.
- Fix: put the shared quality adjustments into one per-head quote helper (`geneticsBookValueAdjustment` + `welfarePremiumMultiplier` + condition) and call it from sell, auction and processing.
- Positive regression: the same herd's per-head quote carries the same genetics premium and welfare multiplier on all three outlets.
- Negative regression: an inbred herd still takes the discount and a low-welfare herd no premium.

## F-BG-08 (Medium) - The genetics ledger cap silently prunes active ancestors

- Evidence class: source-verified.
- Where: `src/farmbench/engine/livestock-cohorts.ts#GENETICS_LEDGER_CAP` (`81`), `#appendGeneticsRecord` (`974-993`); consumers `src/farmbench/engine/livestock-genetics.ts#pedigreeAncestors` (`435-465`), `#resolveCalvingGenetics` (`506-552`).
- Why: at 400 records the append removes the first dead/sold/culled record; when all records are active it shifts the oldest active record. Pedigree walks resolve parents by id in the current ledger, so evicted ancestors vanish and the inbreeding estimate silently drops; calving EPD lookups also lose the sire. No notice or status field reports the truncation.
- Fix: retain ancestors referenced by active animals (pin records with children), or persist ancestors on the offspring record at birth (`ancestors` chain) so pedigree does not depend on ledger retention; disclose the cap/evictions in `get_genetics`.
- Positive regression: with 400 active records and a new calf, the sire's record is still resolvable and the pair inbreeding matches the pre-cap value.
- Negative regression: dead records are still pruned first, and the ledger stays at or under 400.

## F-BG-10 (Medium) - Embryo transfer skips breeding readiness

- Evidence class: source-verified.
- Where: `src/farmbench/engine/advanced-reproduction.ts#transferEmbryo` (`388-393`).
- Why: only donor/recipient species compatibility and recipient open status are checked; age (cow 450 d / ewe 240 d) and condition floors that `breedingReady` enforces for breed and sync are not applied, so a juvenile or thin herd can be made pregnant by a 250,000c transfer.
- Fix: reuse `isBreedingReady(recipient)` (already in the same module, `97-125`) before charging.
- Positive regression: a 200-day-old recipient is refused with `BREEDING_NOT_READY` and no cash moves.
- Negative regression: a mature open recipient still transfers.

## F-BG-01 (Medium, prior) - The pair inbreeding value is taken from a parent before the pedigree coefficient

- Evidence class: source-verified.
- Where: `src/farmbench/engine/livestock-genetics.ts#selectMatings` (`322-332`).
- Why: `sire.inbreedingPct ?? dam.inbreedingPct ?? inbreedingForPair(...) ?? inbreedingCoefficient(...)` uses a parent's own coefficient for the progeny ceiling and skips the pair estimate whenever either parent has a value. Ledger candidates currently carry no `inbreedingPct`, so the tool path is mostly unaffected, but the helper is wrong for any caller that does supply one.
- Fix: compute the pair first - `inbreedingForPair?.(sire.id, dam.id) ?? inbreedingCoefficient(sire.ancestors, dam.ancestors)` - and use recorded parent values only as a fallback.
- Positive regression: a sire/dam pair sharing a grandsire is rejected above the ceiling even when a parent record carries `inbreedingPct: 0`.
- Negative regression: unrelated candidates still return an accepted near-zero recommendation.

## F-BG-11 (Low) - `schedule_sync_protocol` says timed AI resolves on the next Night but waits the protocol interval

- Evidence class: source-verified.
- Where: description `src/farmbench/tools/registry/advanced-reproduction.ts:26` versus `advanced-reproduction.ts#scheduleSyncProtocol` (`190-203`) and `#advanceReproductionNight` (`266-272`).
- Fix: state the protocol's `daysToAi` (7/10/14) in the description or echo `aiDay`/`aiYearIndex` as the due date (the record already carries them).
- Positive regression: the description matches the resolved `aiDay` returned to the agent.
- Negative regression: an overdue protocol still resolves on the first Night at or after its due date.

## F-BG-12 (Low) - The ET parturition forecast row clamps the day but not the year

- Evidence class: source-verified.
- Where: `src/farmbench/engine/advanced-reproduction.ts:453-477`.
- Why: `dueDay: Math.min(365, clock.day + gestationDays)` with `dueYearIndex: clock.yearIndex` puts a transfer late in the year on day 365 of the current year rather than the correct day of the next year. The row is `forecastOnly`, so settlement is unaffected, but the projection misleads.
- Fix: compute the absolute ordinal and split it into year/day like the breed handler (`husbandry.ts:551-560`).
- Positive regression: a day-300 transfer of a 283-day gestation projects into the next year on the right day.
- Negative regression: a day-1 transfer still projects within the same year.

## F-BG-13 (Low) - The donor stamp sums EPDs across records

- Evidence class: source-verified.
- Where: `src/farmbench/engine/advanced-reproduction.ts#donorGeneticsStamp` (`336-358`).
- Why: for each trait it adds every donor record's value, so a donor with two records has double the EPD; the stamp then overstates the donor's merit in every ET calf.
- Fix: average (or take the most recent active record) per trait instead of summing.
- Positive regression: a donor with two records yields the mean EPD, not the sum.
- Negative regression: a single-record donor is unchanged.

## F-BG-03 (Low, prior) - `replacementRate` can return a negative share

- Evidence class: source-verified.
- Where: `src/farmbench/engine/livestock-genetics.ts#replacementRate` (`362-378`).
- Why: `(cullRate + mortalityRate - growthRate)` is rounded without a lower clamp, so growth above cull+mortality yields a negative "share" that flows into projection displays.
- Fix: clamp the result to `0..1`.
- Positive regression: cull 0.1, mortality 0.02, growth 0.2 returns 0, not -0.08.
- Negative regression: the normal case is unchanged.
