# Findings and fixes — Breeding and Genetics Farmer (v3)

Severity-ranked findings re-derived from current source and seed-1 dispatcher probes. "NEW" means surfaced by this audit (no v1/v2 folder exists for this prompt). The closing table records the status of defects documented in the related v2 `cow-farmer` reproduction audit, verified against current code.

## Critical

### BG-01 — Buying an aged/adult animal crashes the run on the next tick (NEW, Critical)

`buyLivestock` derives a purchased animal's birth date from its age: `bornOrdinal = clockOrdinal - ageDays`, `bornYearIndex = Math.floor(bornOrdinal / 365)`, `bornDay = bornOrdinal - bornYearIndex * 365` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:989-992`). On day 1 of year 0 any positive `ageDays` (including the `adult:true` default of 450) yields a negative `bornYearIndex`. The appended `GeneticsRecordState` then fails `assertGeneticsRecord` via `optionalDate` → `isYear` (`src/farmbench/engine/state/invariants-advanced-systems.ts:882,1094-1104,1127-1129`) on the next tick.

Probe: `buy_livestock {speciesId:'dairy_cow', head:2, adult:true}` → `OK`; next `end_phase` → `TypeError: genetics record H-002-P0-1-1 is invalid` at `assertGeneticsRecord`. Also reproduced with `ageDays:400` and `ageDays:50`.

Fix: in `buyLivestock`, do not fabricate a negative calendar year for purchased mature stock. Store `ageDays` on the herd and either omit `bornYearIndex`/`bornDay` on the genetics record (both are optional) or clamp to a valid year/day with an explicit "purchased adult" marker. Add a pre-commit `assertGeneticsRecord` equivalent (or unit test) for the purchase path.

### BG-02 — No breedable replacement is reachable inside the 365-day horizon (NEW, Critical)

The only non-crashing purchase leaves `daysSinceBirth` undefined at buy time, so `breed` assumes maturity on day 1 before the first Night (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:280`, rebreeding check at `:253-273`). After the first Night, `daysSinceBirth` is set to 0 and increments once per day (`src/farmbench/engine/livestock-tick.ts:399-401`). The 60-day voluntary wait and the 450-day cow age floor (`src/farmbench/engine/livestock-breeding.ts:32-37`) mean the next eligible mating is around day 451.

Probe: breed at day 1 → `OK`; breed at day 122 → `BREEDING_NOT_READY { reason:'under-age for breeding', ageDays:121, minAgeDays:450 }`; `schedule_sync_protocol` → `BREEDING_NOT_READY`.

Fix: allow a valid adult purchase (BG-01) so the 450-day floor is satisfied at buy time, and publish `breedableNow`/`daysUntilBreedable` in observation so the agent is not limited to a single pre-Night call.

## High

### BG-03 — Genetics decision arguments are absent from the provider-facing schemas (NEW, High)

`get_genetics` and `manage_livestock` use generated closed `inputSchema`s (`additionalProperties:false`) built from `fallbackArgKeysFor(name)` = per-tool keys + `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/registry.ts:234-247,370-389`, `src/farmbench/tools/input-schema-fallbacks.ts:148-155`). Neither key set contains `sires`, `dams`, `epds`, `ancestors`, `maxPairs`, `ageDays`, `adult`, `bred`, or `daysBred`. Dispatch uses a broad `validationInputSchema` and accepts them if forced, but a native tool-caller cannot express them, so `getGeneticsStatus` returns `recommendations: []` by default and `buyLivestock` can never receive `adult:true` through the advertised schema.

Fix: add typed entries for those keys to `COMMON_TOOL_ARG_KEYS`/`TOOL_ARG_KEYS_BY_NAME` (or hand-written schemas) for `get_genetics`, `manage_livestock`, and `buy_livestock`.

### BG-04 — Real pedigree truth is disconnected from the advice path (NEW, High)

`pedigreeAncestors`, `pedigreeInbreedingPct`, and `geneticsStatusForHerd` (`src/farmbench/engine/livestock-cohorts.ts:847-937`) have zero live callers (verified by repository-wide search). `getGeneticsStatus` filters `state.genetics.records` only for display (`registry-livestock-depth.ts:600-608`), and `selectMatings` computes inbreeding from caller-supplied `ancestors` (`src/farmbench/engine/livestock-genetics.ts:213-215`).

Fix: use `geneticsStatusForHerd` to build candidates and `pedigreeInbreedingPct(records, sireId, damId)` for `MatingRecommendation.inbreedingPct`, with the caller-supplied value only as an explicit override.

### BG-05 — Offspring EPDs and inbreeding are fabricated constants (NEW, High)

`calveAnimals` passes `sireEpd = 0.5`, `damEpd = 0.3` to `expressEpd` and writes `inbreedingCoefficient: 0` for every newborn (`src/farmbench/engine/livestock-cohorts.ts:1117-1151`). No ranked parent's EPD enters the offspring, and no related mating accumulates inbreeding. There is no EPD premium or inbreeding penalty in any sale or scoring path.

Fix: resolve the real sire/dam genetics records at calving, pass their EPDs (or `MatingRecommendation.expectedProgeny`) into `expressEpd`, and compute inbreeding with `pedigreeInbreedingPct`; add the resulting EPD/inbreeding to sale settlement and NAV.

### BG-06 — Genetics ledger/birth records exist only under realism detail (NEW, High)

Default `standard` ruleset resolves `livestockDetail = 'herd'` (`src/farmbench/engine/run-config.ts:111-125`); `advanceHerdDetail` returns early when detail is `herd` (`src/farmbench/engine/livestock-detail-tick.ts:115`), so `calveAnimals` (`:298`) never runs in a standard seed-1 season. Purchases still append genetics rows (`registry-livestock-sales.ts:988-1003`), but breeding produces no offspring pedigree.

Fix: run a minimal per-head pedigree/EPD write at calving in standard herds (or explicitly gate the persona on `--ruleset realism_v1 --livestock-detail individual` and document it).

### BG-07 — Embryo transfer has no donor accounting or genotype link (NEW, High)

`transferEmbryo` validates donor species only, writes the recipient's `breeding` state and a transfer record, and never depletes/caps donor embryos or records sire/dam EPDs for the embryo (`src/farmbench/engine/advanced-reproduction.ts:269-341`). Probe: transfer succeeded/failed resolution on the recipient while the donor was unchanged.

Fix: add `donorEmbryosAvailable` (from a superovulation action), decrement per attempt, cap transfers per donor/window, and copy donor EPDs/`sireId` into the recipient pregnancy and subsequent offspring genetics records.

### BG-08 — `cull_livestock` bypasses the arrival standstill (NEW, High)

`cull_livestock` calls `saleGateForHerd` but not `arrivalStandstill`, `herdQuarantined`, or `checkLivestockSaleAllowed` (`src/farmbench/tools/registry/animal-care.ts:583-749`), unlike `manage_livestock sell`/`auction` (`src/farmbench/tools/livestock/registry-livestock.ts:1248-1301`, `registry-livestock-depth.ts:215-228`). Probe: culling a herd bought the same day returned `OK` with a $1,277 payout instead of `STANDSTILL_BLOCK`.

Fix: call the full gate chain at the top of the `cull_livestock` handler and return the published codes.

## Medium

### BG-09 — Timed AI is not better than plain AI and costs ~9x more (NEW, Medium)

`advanceReproductionNight` hardcodes `heatDetection:'synchronized'` (`src/farmbench/engine/advanced-reproduction.ts:204-207`), whose factor is 0.95 versus `observed:1` (`src/farmbench/engine/livestock-ration.ts:391-395`). Net ovsynch conception `0.68×0.95×1.05 = 0.678` vs plain AI `0.68`; sync costs 32,000–38,000 cents vs the 3,500-cent standard AI fee (`advanced-reproduction.ts:22-41`, `livestock-ration.ts:398-402`).

Fix: raise `HEAT_DETECTION.synchronized` above `observed` (or protocol efficacies) and expose `semenSku`/`sireId` on `schedule_sync_protocol` so elite semen is bookable.

### BG-10 — Observation omits mating advice and ceiling headroom (NEW, Medium)

`buildObservation` herd view carries breeding/calving fields only (`src/farmbench/engine/observe.ts:684-724`); pending-AI alerts are present (`:922`) but there are no genetics alerts, no selection-index ranking, no inbreeding percentage, and no breeding/genetics entry in `visibleProfitOpportunities`.

Fix: add a compact genetics block and ceiling-headroom alert per herd and publish a breeding opportunity naming `get_genetics`/`mating_plan`/`schedule_sync_protocol`/`transfer_embryo`.

### BG-11 — `feedlot` excluded from sync/ET (NEW, Medium)

`advancedReproduction.breedable()` maps only dairy/beef cow, sheep, goat/doe (`src/farmbench/engine/advanced-reproduction.ts:98-103`), while `herdBreedingSpecies` (`livestock-breeding.ts:270-286`) and `breedingSpeciesForHerd` (`registry-livestock-sales.ts:739`) include `feedlot` for `breed`.

Fix: add `feedlot -> 'cow'` to `breedable()`.

### BG-12 — Replacement-rate helpers are dead (NEW, Medium)

`replacementRate`, `DEFAULT_REPLACEMENT_RATES`, and `projectHerdStructure` (`src/farmbench/engine/livestock-genetics.ts:18-23,251-322`) have no live callers; `livestock-growth.ts` carries an independent `replacementRate` field.

Fix: surface a `replacementTargetHead` from `replacementRate` in `getGeneticsStatus` and observation.

### BG-13 — Genetics is cosmetic to profit within a year (NEW, Medium)

Cull/auction/settlement prices derive from weight × condition × catalog price (`src/farmbench/engine/livestock-breeding.ts:136-155`, `registry/animal-care.ts:688-706`), and scoring has no genetics NAV bucket. Probe: NAV unchanged at 26,586,000 cents after a full genetics action set. Benchmark profitability is itself unresolved (`lat.md/agent-readiness.md#Final remediation pass`, `lat.md/validity-evidence.md#Baselines`).

Fix: add a catalog-backed EPD premium and inbreeding discount to sale settlement, write selected EPDs into offspring and NAV, and enforce the inbreeding ceiling in `breed`. Treat the profitability floor as a separate external-data decision.

## Status of v2-era reproduction findings (verified in current code)

| Prior finding | Status | Evidence |
|---------------|--------|----------|
| Genetics selection tools advisory-only / `selectMatings` unused | **FIXED** | `src/farmbench/tools/livestock/registry-livestock-depth.ts:174-196,573-631` call `selectMatings`/`selectionIndex`/`inbreedingCoefficient`. |
| `advanceGestation` had no caller | **FIXED** | `src/farmbench/engine/livestock-breeding.ts:246` (inside `advanceHerdGestation`), Night tick at `livestock-tick.ts:338`; calving verified by probe. |
| `breed` defaulted `gestationDays` to 150 | **FIXED** | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:227-231` uses `BREEDING_WINDOWS[expected].gestationDays`. |
| `parturition` scheduled item dead | **FIXED** | Consumed by `parturitionLivestock` (`registry-livestock-husbandry.ts:1278-1372`), surfaced in `observe.ts:707-722`. |
| Colostrum dead end (`reserveL` never passed) | **FIXED** | `registry-livestock-husbandry.ts:1343-1356` passes `colostrumReserveL` to `recordHerdBirth`. |
| `advanceReproductionNight` not wired at Night | **FIXED** | `src/farmbench/engine/labor-system.ts:544`; timed AI resolved in seed-1 probe. |
| Pending-AI alerts not surfaced | **FIXED** | `src/farmbench/engine/observe.ts:922`; probe alert `"Timed AI due on H-002"`. |
| `GENETICS_LEDGER_CAP` vs invariant mismatch | **FIXED** | `livestock-cohorts.ts:75` = `invariants-advanced-systems.ts:33` = 400; `appendGeneticsRecord` trims. |
| `buyLivestock` set no age | **FIXED (partial)** | `registry-livestock-sales.ts:874-892` accepts `adult`/`ageDays`/`bred`/`daysBred`, but BG-01 makes aged purchases crash. |
| Sale gates on cull path | **STILL OPEN (NEW BG-08)** | `cull_livestock` omits standstill/quarantine/withdrawal checks. |
| Age advances 4x/day | **FIXED** | `src/farmbench/engine/livestock-tick.ts:399-401` increments once at Night; however BG-02 (age floor) remains. |

## Cross-cutting notes

- Only files inside `agent-readiness-v3/breeding-genetics-farmer/` were written; no source, `lat.md/`, or other folder was modified.
- All cited symbols and line numbers were read from the current tree. Probe scripts lived in `/tmp/opencode/` and are not part of the deliverable.
