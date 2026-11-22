# Findings and fixes — grain-bin dust-fire farmer

Severity-ranked findings from a source-verified audit of the grain-bin-safety operational loop. Every section-4 symbol was opened in source and its callers traced across `src/`, the dispatcher, sale paths and nightly systems. The intended fixed-seed dispatcher probe could not run because this environment injects `EIO reading ...` / `Input/output error` failures on many `src/**` files and all available `bun` binaries; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Duplicate `manage_storage enter_bin` path enforces the gate but computes no risk, records no entry, and applies no loss or incident — the safety ledger is bypassable. | 3, 4 |
| F-02 | **High** | No pre-entry bin-risk observation: the score exists only inside the mutating `bin_entry` tool; grain notices carry no enabling tool; `get_safety_status` filters out the loss notice. | 1, 2 |
| F-03 | **High** | Risk model uncalibrated: dust-fire == mycotoxin formula, 20/25 °C hardcoded instead of probed, no humidity, and 40/50/60 thresholds disagree. | 2, 4, 5 |
| F-04 | **High** | Mycotoxin sale regrade overwrites a more severe `smoke_damaged` grade (`sample` 15 % instead of smoke 35 %) on wet, burnt lots. | 6 |
| F-05 | Medium-High | `wetBinSpoilageBu` is dead code; live Night shrink uses a flat 0.001 rate and mycotoxin never drives spoilage quantity. | 5 |
| F-06 | Medium-High | Bin-prep spoil-rate differentiation is `realism_v1`-only; `prep_bin` charges cash but is a no-op in the default `standard` ruleset. | 5, 7 |
| F-07 | Medium | Dust fire removes no bushels and emits no incident; the 10 % book cut plus 35 % grade dock is unreconciled and untested. | 4, 6 |
| F-08 | Medium | A successful `bin_entry` writes two owner-exposure records; a stale test calls the tool without `lotId`, disagreeing with the handler. | 3 |
| F-09 | Medium | No driver, persona, scenario or counterfactual exercises bin safety, so no evidence a bin-safe agent beats a naive one. | 7 |
| F-10 | **Critical** | No fixed seed is profitable and no profitability floor exists; bin safety can only shrink a ~$50k structural loss. | 7 |
| F-11 | Info (works) | Gate enforcement, entry records, real 10 % smoke loss, mycotoxin dockage, wet clocks, Night shrink, drying/aeration mutation, grade table, invariants, 1460-tick clock, dual-basis scoring. | all |

---

## F-01 — High — duplicate `enter_bin` path bypasses the safety ledger

- **Evidence:** the dedicated `bin_entry` tool (`src/farmbench/tools/registry/operations.ts:451-546`) calls `binEntryAllowed` (`:473-478`), `binDustFireRisk` (`:484-488`) and `recordBinEntry` on both denied (`:494-503`) and allowed (`:510-519`) paths, and records a safety incident on denial (`:490-493`). The second path, `manage_storage action=enter_bin` (`src/farmbench/tools/registry/storage.ts:386-424`), calls only `binEntryAllowed` (`:403`) and returns `{ allowed:true, reasons:[] }` (`:415-423`) — no `lotId`, no risk, no `recordBinEntry`, no incident, no exposure. Both are registered: `storageToolEntries` at `registry.ts:149`, `operationsToolEntries` at `registry.ts:152`.
- **Effect:** an agent can choose the consequence-free path and enter a high-risk bin with an empty audit trail, defeating the recorded-gate requirement in [[lat.md/environmental-systems#Worker safety]]. The two paths also disagree on bad input: `storage.ts:397-402` throws `RangeError` for missing booleans (harness fault) while `operations.ts:462-465` defaults them to `false` and returns a domain `ENTRY_DENIED`.
- **Fix:** delete the `enter_bin` branch from `registry/storage.ts:386-424` (and its entry in `allowedActions` at `:811-819`) or make it delegate to the same `bin_entry` handler; keep `oxygenPct`/`crustedGrain`/`harnessUsed`/`standbyObserver` in `manage_storage`'s fallback schema only if they route to `bin_entry`. Add a dispatcher test asserting that *every* successful entry path appends exactly one `binEntries` record.

## F-02 — High — no pre-entry bin-risk observation

- **Evidence:** `FieldObservation` (`src/farmbench/engine/observe.ts:173-190`) has soil water/temperature/GDD/trafficability but no bin, moisture, risk, temperature or humidity field. `binDustFireRisk` (`bin-entry.ts:36-46`) is computed only by the mutating `bin_entry` tool (`operations.ts:484-488`). `noticeEnablingTool` (`observe.ts:2165-2179`) maps only five codes, none grain-safety. `get_safety_status`'s notice filter (`registry/observe.ts:1168-1176`) keeps `SAFETY_INCIDENT`/`ROAD_RESTRICTED`/`LABEL_VIOLATION`/`REGULATORY_BLOCK`, excluding `BIN_DUST_FIRE_LOSS`.
- **Effect:** the persona cannot monitor bin dust-fire risk or mycotoxin index before deciding to enter or dry — it can only learn the score by paying the entry consequence. Notices appear in the general observation (`:1006-1021`) but without an enabling tool. [[lat.md/tools#Observations]]
- **Fix:** add a read-only `get_bin_safety_status` tool returning per-lot `binDustFireRisk`, `mycotoxinRiskIndex`, `wetHoldingHours`/`limit`, `moisturePct`, `grade` and structure prep date; add a `grainSafetyAlerts()` source to `buildObservation`; add `BIN_DUST_FIRE_LOSS`/`SILO_HEATING`/`WET_HOLDING_LIMIT` cases to `noticeEnablingTool` and include `BIN_DUST_FIRE_LOSS` in `get_safety_status`.

## F-03 — High — uncalibrated risk model and inconsistent thresholds

- **Evidence:** `binDustFireRisk` is a thin wrapper over `mycotoxinRiskIndex` (`bin-entry.ts:41-45`, `drying.ts:411-431`) — one formula, not independent dust and mold models. `grainTemperatureC` defaults to 20 °C (`operations.ts:484-487`) and is hardcoded to 20 at sale (`registry/markets.ts:430`, `registry/logistics.ts:713`) and 25 at Night (`market-system.ts:198-200`); no humidity input exists. Advisory at `> 40` (`operations.ts:538-542`), loss at `> 60` (`bin-entry.ts:30,87-92`), sale dock at `>= 50` (`registry/markets.ts:433`, `registry/logistics.ts:716`).
- **Effect:** "hot humid grain" is not really sensed; a caller can suppress risk by omitting temperature, and the agent receives three incompatible signals for one index. Missing moisture/wet hours silently score 0 via `?? 14` / `?? 0` (`bin-entry.ts:42-44`).
- **Fix:** persist grain temperature and humidity on the lot/structure seam and pass them explicitly; separate dust-fire from mycotoxin curves; publish one threshold set used by the advisory, loss and dock gates; surface an explicit `riskUnavailable` state when probes are missing.

## F-04 — High — mycotoxin regrade overwrites the more severe smoke grade

- **Evidence:** both sale paths set `effectiveGrade = suspect ? 'sample' : (lot.grade ?? 'US No. 1')` (`registry/markets.ts:434-436`, `registry/logistics.ts:716-717`) and pass it to `settledLotPriceCents` (`:468-473`, `:750-756`). `GRADE_DISCOUNTS` prices `smoke_damaged` at 0.35 and `sample` at 0.15 (`market-sale-paths.ts:34,36`).
- **Effect:** a lot that is both `smoke_damaged` and mycotoxin-suspect is sold as `sample`, applying a *smaller* 15 % discount and understating dust-fire damage on exactly the wet lots most likely to be both. [[lat.md/compliance-trade]]
- **Fix:** compute the most severe applicable grade from `GRADE_DISCOUNTS` in both paths; add a seeded test for a lot satisfying both predicates asserting the 35 % dock and the reconciled cash.

## F-05 — Medium-High — `wetBinSpoilageBu` dead code; spoilage rate uncalibrated

- **Evidence:** `wetBinSpoilageBu` (`drying.ts:133-160`) has **no production caller**; it is unit-tested (`tests/unit/engine/chunk-t4-binprep.test.ts:130-160`) and exported in `api-manifest.json:983` only. The live Night branch calls `siloHeatingLossBu(lot.quantity, 1, 0.001, prepMultiplier)` (`market-system.ts:239-246`; alias of `grainQualityDecayBu`, `storage-logistics.ts:392-402`). `mycotoxinRiskIndex` is consumed at sale (`registry/markets.ts:428`) and in the dust score (`bin-entry.ts:41`) but never by `advanceWetHoldingClocks` (`storage-logistics.ts:128-175`).
- **Effect:** the documented moisture/prep-sensitive spoil curve in [[lat.md/crop-operations#Hauling and storage]] is advisory-only; the actual shrink is a flat 0.1 %/night regardless of how hot or wet the grain is.
- **Fix:** wire `wetBinSpoilageBu` into `market-system.ts:239-246` with real moisture/hours/prep inputs as the canonical curve; feed the index into shrink and an alert; add a seeded counterfactual (dried vs wet) on realised bushels and cash.

## F-06 — Medium-High — bin-prep is a no-op on the default ruleset

- **Evidence:** `market-system.ts:190-196` states the differentiated tick-math applies only in `realism_v1`; standard keeps the exact legacy `0.001` rate. `manage_storage prep_bin` charges `BIN_PREP_COST_CENTS`, books owner hours and sets `lastBinPrepYearIndex`/`binBaited` (`registry/storage.ts:244-384`), but `prepMultiplier` on standard runs is neutral except for failed-infrastructure factors (`market-system.ts:216-218`).
- **Effect:** the persona pays for prep/aeration without a standard-ruleset spoilage return; standard is the leaderboard default ([[lat.md/architecture#Rulesets and comparability]]).
- **Fix:** apply the prep multiplier in `standard` with a published calibration (or publish an explicit standard spoil table), and assert a seeded NAV delta between prepped and unprepped wet bins.

## F-07 — Medium — dust fire removes no bushels; double dock unreconciled

- **Evidence:** `recordBinEntry` changes `valueCents` and `grade` only (`bin-entry.ts:107-115`); `lot.quantity` is untouched. No `dust_fire`/`fire` event is emitted (contrast `INCIDENT_PLAYBOOKS` in [[lat.md/runner-scripts#Emergency response playbooks]]). The 10 % book cut (`:93`) plus `smoke_damaged` 0.35 sale haircut (`market-sale-paths.ts:34,140-192`) have no test of their combined realised value. `GRADE_MULTIPLIERS` has no `smoke_damaged` key (`market-sale-paths.ts:199-214`).
- **Effect:** "does a fire truly destroy grain" is only half satisfied; the magnitude and double-count are uncalibrated and unauditable by the agent.
- **Fix:** add a bounded bushel loss plus a seeded dust-fire incident; choose one authoritative dock and add a settlement reconciliation object; add `smoke_damaged` to `GRADE_MULTIPLIERS`.

## F-08 — Medium — duplicate owner exposure and stale test expectations

- **Evidence:** the tool calls `resolveOwnerExposure` with id `EXPOSURE-BIN-<lotId>-<day>` (`operations.ts:520-529`) and the dispatcher choke adds `EXPOSURE-bin_entry-<year>-<day>` (`runner/dispatcher.ts:1370-1377`). `appendOwnerExposure` deduplicates only by exact id (`owner-exposure.ts:53-76`), so both persist and each adds `GUARDED_RISK = 0.1` (`:103-133`). `tests/unit/runner/safety-succession-tools.test.ts:10-38` calls `bin_entry` without a `lotId` yet expects `ENTRY_DENIED`/`OK`, while the handler returns `UNKNOWN_LOT` first (`operations.ts:479-483`).
- **Effect:** one entry double-counts confined-space hazard; the stale test erodes confidence in the gate path (runtime confirmation unavailable).
- **Fix:** make the dispatcher choke the single exposure writer (or unify the id scheme); update the test to supply a seeded lot id and assert one exposure event.

## F-09 — Medium — no bin-safety scenario, driver or counterfactual

- **Evidence:** `bin_entry`, `store_grain`, `aerate` and `prep_bin` are absent from `runner/scripted.ts`, `runner/lifecycle-drivers.ts`, `runner/personas.ts` and `runner/scenario-library.ts`; only `manage_storage dry_batch` appears (`scripted.ts:570`). No lifecycle/scenario family covers grain safety ([[lat.md/runner-scripts#Stress packs and scenario families]]).
- **Effect:** no published score band or counterfactual proves the strategy is playable or profitable, even though the mechanics are wired.
- **Fix:** add a `grain_safety` lifecycle driver/scenario family and a seed-1/2/3 counterfactual (bin-safe vs hot-bin) with a published NAV band.

## F-10 — Critical — no profitable fixed seed and no profitability floor

- **Evidence:** `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 `profitCents` −5,634,594 / −5,100,325 / −4,928,778, all `profitable:false`; `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] say fixed costs and yield need external calibration and `scripts/check-reference-year.ts` enforces no profitability floor. [[lat.md/agent-readiness]] lists this as the shared external-data gap across audit sweeps.
- **Effect:** cooling/drying can only shrink a ~$50k structural loss; the benchmark cannot be "won" by this edge, so the loop is not agent-*ready* even though it is functional.
- **Fix:** calibrate fixed obligations/capital/yields, enforce a published profitability floor, and add the counterfactual from F-09 showing a bin-safe arm beating a naive one on seed 1.

## F-11 — Info (verified working, no fix required)

- `bin_entry` is a live, provider-visible tool: `operationsToolEntries` in `TOOL_REGISTRY` (`registry.ts:152`), non-placeholder (`registry.ts:492-495`), with an enabling fallback schema (`input-schema-fallbacks.json` `tools.bin_entry`). [[lat.md/tool-domains#Schema fallbacks]]
- The confined-space gate is enforced and logged on both outcomes (`operations.ts:473-519`), with a dispatcher `OWNER_CAPABILITY_BLOCKED` choke (`dispatcher.ts:1024-1050`).
- `recordBinEntry` applies a real 10 % loss + `smoke_damaged` grade + ledger posting + notice (`bin-entry.ts:87-130`), bounded by `MAX_BIN_ENTRIES` (`:27,84`) and validated by `assertBinEntryState` (`state/invariants.ts:13,148`).
- `mycotoxinRiskIndex` docks wet/long-held grain at both `sell_spot` (`registry/markets.ts:428-436`) and `settle_elevator` (`registry/logistics.ts:711-717`) through the grade table (`market-sale-paths.ts:22-37`).
- Wet-holding clocks advance each phase (`market-system.ts:162-183`); Night shrink changes quantity, value and grade with notices (`:185-306`); drying and aeration mutate real lot state and post ledger entries (`drying.ts:220-254,586-677`).
- Four-phase/365-day clock (1460 ticks; `clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`) and dual-basis scoring (`scoring.ts#scoreFarmRun`).

## Recommended fix order

1. **F-01, F-04** — remove the consequence-free entry path and stop the sale regrade from undercutting smoke damage; these are correctness bugs that change realised cash today.
2. **F-02, F-03** — expose a read-only bin-risk status and calibrate the risk inputs/thresholds so an agent can perceive and act before entering or selling.
3. **F-05, F-06, F-07** — make the spoilage and prep curves live and calibrated on `standard`, and reconcile dust-fire loss into bushels, incidents and one authoritative dock.
4. **F-08** — deduplicate owner exposure and refresh the stale gate test.
5. **F-09, F-10** — add a grain-safety driver/counterfactual, then rebalance economics and enforce a profitability floor; verify with seeded `invokeTool` probes once runtime EIO is resolved.
