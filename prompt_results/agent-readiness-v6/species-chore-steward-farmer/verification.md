# Verification and evidence

## Evidence classes

| Class | Used | Notes |
|---|---|---|
| `source-verified` | Yes — all findings | Read from the current `src/` tree on 2026-12-29. Every symbol a finding names was opened and its wiring re-traced to a live caller/consumer. |
| `committed-artifact` | No | No committed artifact records the species-chore loop; the `v6-chore-discipline-farmer` lens is a machine-condition proxy (`runner/lifecycle-drivers-environmental.ts:1770-1777`), not a species-chore measurement. |
| `runtime-probed` | No | No fixed-seed dispatcher probe was run (no explicit operator authorization). |
| `historical` | Yes — leads only | Prior report and post-remediation notes were treated as leads and every item re-checked in source. |

## What was withheld

- `bun test` and the full check chain were **not** run.
- No live model provider was used.
- No fixed-seed 365-day dispatcher run was executed.
- No source, test, catalog, config or `lat.md/` file was modified. `prior/` and `probes/` were not touched.
- The existing `prompt_results/agent-readiness-v6/species-chore-steward-farmer/*.md` stubs were replaced by this report.

## Seed, ruleset, opening scenario, horizon

| Item | Value | Source |
|---|---|---|
| Opening/seed | `farmbench` (`OPENING_SEED`), probe seed `1` not executed | `engine/scenario.ts:295` |
| Ruleset | `realism_v1` | `engine/run-config.ts:236` |
| Opening scenario | canonical `buildStartingState()` (leases, fields, `H-001` layer 60 head, `L-002` feed 2,000 kg) | `engine/scenario.ts:522`, `:205-219`, `:180-205` |
| Horizon | 365 days × 4 phases (morning/afternoon/evening/night) | `engine/clock.ts:24-61`, `:112` |
| Livestock detail | `individual` | `engine/run-config.ts:238` |

## Source anchors resolved in this pass

| Anchor | Line(s) | Status |
|---|---|---|
| `species-husbandry.ts#SPECIES_CHORES` | 182-249 | present (9 chores) |
| `species-husbandry.ts#performSpeciesChore` | 281-601 | present; `mortality_pickup` branch at 534 is a no-op |
| `species-husbandry.ts#speciesChoreAlerts` | 669-782 | present |
| `species-husbandry.ts#speciesChoreProjection` | 787-808 | present; cap 8 at 784 |
| `species-husbandry.ts#registerSpeciesDetail` | 813-838 | present |
| `species-husbandry.ts#guardianWalkReduction` | 605-642 | present |
| `species-husbandry.ts#advanceSpeciesChoresNight` | 946-1057 | present, live caller at `labor-system.ts:580` |
| `species-husbandry.ts#floorEggNightPatch` | 876-943 | present (called from the Night pass) |
| `care.ts#CARE_TASK_SPECS` | 54-152 | present |
| `care.ts#careStatus` | 399-450 | present |
| `care.ts#herdIsNeglected` | 453-455 | present |
| `care.ts#recordCareTask` | 515-570 | present |
| `care.ts#recordDisposalCareTask` | 746 | present |
| `predation.ts#registerPredation` | 237-268 | present |
| `predation.ts#predationRisk` | 376-445 | present |
| `predation.ts#assignedGuardianReduction` | 272-290 | present |
| `predation.ts#assignGuardian` | 301-345 | present |
| `predation.ts#installPredatorControl` | 699-747 | present |
| `predation.ts#advancePredationNight` | 895-1070 | present, live caller at `labor-system.ts:571` |
| `predation.ts#predationAlerts` | 1091-1192 | present |
| `labor-system.ts#createLaborSystem` | 601 | present |
| `labor-system.ts#runNightDomainPasses` | 551-598 | present (module-private); both callers traced |
| `registry/species-husbandry.ts#speciesHusbandryToolEntries` | 21-127 | present (4 entries) |
| `registry/predation.ts#predationToolEntries` | 23-184 | present |
| `tools/livestock/livestock.ts#livestockToolEntries` | 127 | present |
| `observe.ts#buildObservation` | 5509 | present |
| `observe-views.ts` | 7617, 8845-8848 | present |
| `observe-alerts.ts` | 5241-5330 | present |
| `ledger.ts#postLedgerEntry` | 150 | present |
| `scoring.ts#scoreFarmRun` | 1408 | present; `refusedLotNavHaircutCents` at 799-823 |
| `zone-observability.ts#livestockNavValueCents` | 397 | present |
| `state/invariants.ts#assertStateInvariants` | 256 | present; species detail check in `invariants-extra.ts:684-702` via `assertCropAnimalCareState` (`invariants.ts:151`) |
| `food-safety.ts#eggLotContaminationShare` | 587-604 | present |
| `food-safety.ts#disposeContaminatedEggs` | 846-905 | present |
| `food-safety.ts#contaminatedEggLots` | 911-919 | present |
| `automation-effects.ts#EGG_CENTS_PER_DOZEN` | 75-78 | present (320 c/dozen from catalogue) |
| `poultry.ts#poultryFlockObservation` | 1044-1090 | present |
| `poultry.ts#floorEggDegradationFor` | 765-800 | present |
| `poultry.ts#layerProductionFactor` | 722-750 | present |

## Cross-checks performed

- **Exposure** — one registry entry per tool; no placeholder or alias shadow entry; provider schema keys derived from `handlerArgSurfaceFor(name,{strict:true})` (`registry.ts:393-421`) and `input-schema-fallbacks.json`.
- **Phase** — `perform_species_chore`, `register_species_detail`, `dispose_contaminated_eggs`, `manage_predation` declare `M/A/E`; `get_species_status` declares `*`; the dispatcher enforces phase (`runner/dispatcher.ts:1218-1232`).
- **Reachability** — cash, species, operator, withdrawal and live-head gates all traced; guardian-dog purchase path traced; opening herd traced.
- **Duplicate ids** — egg lot `EGG-CHORE-<herd>-<year>-<day>` with existence check; `uniqueNoticeId` for all notices; `allocateHerdId`/high-water for herds (unchanged).
- **Integer quantities** — `dozens` and `drawUnits` are integral; head/unit quantities not caller-supplied.
- **Ledger** — every chore posts a balanced `labor`/`cash` entry; the only ledger gap is the minted egg lot (SC-06).
- **Invariants** — `assertCropAnimalCareState` covers `speciesDetail` bounds and limited chore-id membership; validates after a tick.
- **Rollback** — all rejections return the input state unchanged and post nothing.
- **Year boundary** — ordinal arithmetic (`yearIndex*365 + day`) and stamped year indices carry intervals across the rollover.

## What remains unverified

- Whether the public dispatcher actually commits the state for any of these tools at runtime (no probe).
- Whether a 365-day fixed-seed run is technically clean end to end (issue-free terminal state) or economically viable for this persona.
- Whether the 60-layer opening flock's fallback production path sustains `productUnits` through a full season under real feed/water logic.
- Any numeric profitability claim.

## Existing test coverage (read only, not executed)

- `tests/unit/engine/species-husbandry.test.ts` — chore vocabulary, registration gate, poultry effects, refusal on wrong species, alerts/observation, invariants, dispatcher reachability (8 tests).
- `tests/unit/r83-agent3-egg-cold-chain.test.ts`, `tests/unit/w4-poultry.test.ts`, `tests/unit/w4-care.test.ts`, `tests/unit/entity-readiness/animals-guardian-dog.test.ts`, `tests/unit/v6-domain-night.test.ts`.
- **No test covers** `mortality_pickup`, interval enforcement, the chore-path egg contamination stamp / `dispose_contaminated_eggs`, the minted-lot ledger posting, or the direct-chore capacity gate for species chores. Regression scenarios for each are proposed in `findings-and-fixes.md`.

---

## Remediation verification (2026-12-31)

All commands were run with `timeout 180` from `/workspace/farmer-bench`.

| Command | Result |
|---|---|
| `timeout 180 bun test tests/unit/agent-readiness-v6-species-chore-steward-farmer.test.ts` | **PASS — 25 pass / 0 fail** (104 assertions) |
| `timeout 180 bun test tests/unit/engine/species-husbandry.test.ts tests/unit/agent-readiness-v6-species-chore-steward-farmer.test.ts` | **PASS — 32 pass / 0 fail** |
| `timeout 180 bun test tests/unit/w4-poultry.test.ts` | **PASS — 12 pass / 0 fail** |
| `timeout 180 bun test tests/unit/entity-readiness/animals-guardian-dog.test.ts` | **PASS — 28 pass / 0 fail** |
| `timeout 180 bun test tests/unit/animal-fixes-critical.test.ts` | **PASS — 7 pass / 0 fail** |
| `timeout 180 bunx biome check` on the touched source/test files | **No errors** (1 pre-existing info in `tools/registry.ts:1274`) |
| `timeout 180 bunx lat check` | **304 pre-existing errors**; none in edited `lat.md/livestock-systems.md` paragraphs, and new symbol links (`FLOOR_EGG_COOP_TEMP_C`, `guardianWalkRefusal`) resolve |
| `timeout 180 bun test tests/unit/w4-care.test.ts` | 11 pass / 1 pre-existing failure (`PRODUCT_SPECIES_MISMATCH` drench-species check, unrelated) |
| `timeout 180 bun test tests/observation-alerts.test.ts` | 10 pass / 1 pre-existing failure (`sell_direct` vs `sell_product` pending-expiry, unrelated) |
| `timeout 180 bun test tests/unit/tools/registry-inventory.test.ts` | 5 pass / 1 pre-existing failure (canonical tool union drift from parallel remediation, unrelated) |

### New regression coverage by finding

| Finding | Regression test names |
|---|---|
| SC-01 | `SC-01 mortality_pickup` (positive, no-dead-stock, alert gating) |
| SC-02 | `SC-02 contaminated egg lot cure` (positive, clean-lot negative) |
| SC-03 | `SC-03 interval and per-chore phase enforcement` (45-day interval, interleaving) |
| SC-04 | `SC-04 direct-chore capacity` (no-crew-hours refusal, usage readout) |
| SC-05 | `SC-05 guardian-walk prerequisites and refusals` (stale-water refusal, water_yard positive) |
| SC-06 | `SC-06 egg-lot inventory ledger parity` |
| SC-07 | `SC-07 chore description parity` |
| SC-08 | `SC-08 warm-storage egg haircut` (warm 7/14-day steps, cold 21-day path) |
| SC-09 | `SC-09 opening layer flock collect_eggs` (positive, zero-units negative) |
| SC-10 | `SC-10 status and projection coverage` (unregistered herd list, empty farm, sort + truncation) |
| SC-11 | `SC-11 lat.md price-list parity` |
| SC-12 | `SC-12 zero-head chores and foot-trim care` (zero-head refusal, dated foot trim + +2 health) |
| SC-13 | `SC-13 livestock domain gating` (crop-only hidden, livestock exposed, contaminated-lot exception) |

### Files changed in remediation

- `src/farmbench/engine/species-husbandry.ts`
- `src/farmbench/engine/state/herd-state.ts`
- `src/farmbench/engine/state/herd-care-state.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/engine/state/invariants-community.ts`
- `src/farmbench/engine/care.ts`
- `src/farmbench/engine/predation.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/tools/registry/species-husbandry.ts`
- `src/farmbench/tools/registry/predation.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/tool-codes.ts`
- `src/farmbench/tools/livestock/registry-livestock.ts`
- `lat.md/livestock-systems.md`
- `tests/unit/agent-readiness-v6-species-chore-steward-farmer.test.ts` (new)
