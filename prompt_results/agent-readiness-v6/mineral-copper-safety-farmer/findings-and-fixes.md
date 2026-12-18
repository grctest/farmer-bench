# Findings and fixes — mineral-and-copper-safety farmer

Severity rubric (from the prompt): **Critical** = core-loop blocker, state corruption, harness crash, or money mint; **High** = advertised capability dead, materially misleading, economically exploitable, or major compliance gap; **Medium** = partial mechanic, hidden state, or material agent friction; **Low** = localized schema/document/helper drift.

All findings are **source-verified** against current `src/farmbench`. **No runtime probe was performed**; no tests were run. Older audit text was used only as a historical lead.

## Summary

| ID | Severity | Title | Status |
|---|---|---|---|
| MC-01 | High | Minerals-path copper dose is not stamped or already-dosed-guarded; Night can poison the same sheep flock twice | Re-derived from historical CN-H; confirmed open at current symbols |
| MC-02 | Medium | 100-head attribution cap yields different sale-gate outcomes by detail tier; documented group withdrawal not backed by state | Carried MN-01; confirmed open at current symbol owner |
| MC-03 | Low | Mineral-deficiency alert publishes `supplement_minerals`, which is not a registered tool | Re-derived from historical CN-I; confirmed open |
| MC-04 | Low | `assess_mineral_status` still labels state-derived flags as caller-reported; mineral aliases / `allowHazard` undeclared | New |

Counts: **0 Critical, 1 High, 1 Medium, 2 Low**.

---

## MC-01 (High) — Minerals-path copper dose is not stamped; Night can poison the same flock twice

**Symptom.** `manage_livestock action=minerals` from a cattle `mineral-mix` lot applies `applyCopperPoisoning` synchronously at `src/farmbench/tools/livestock/registry-livestock-followups.ts#mineralsFollowup` (lines 770-863): head/value write-down, health hit, treatment/withdrawal and a vet-fee ledger posting. Unlike the `feed` path (`src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock`, lines 755-761 and 945-952), the minerals path never adds `copperDoseStampKey(lotId, yearIndex, day)` to `herd.copperDoseStamps` and never checks `copperAlreadyDosed`. The Night authority `src/farmbench/engine/livestock-nutrition.ts#applyNightlyCopperDose` (lines 926-978, called from `src/farmbench/engine/livestock-tick.ts` line 1949) dedupes **solely** on that stamp. Preconditions reachable in play: sheep herd, active feed lot (`feedLot.feedLotId` or `feedQuality.sourceId`) naming a copper-bearing lot outside sheep scope, and `herd.minerals.inventoryKg > 0` (guaranteed by `supplementMinerals`). Then the same physical dose is assessed and applied again at Night: a second health hit, a second `deathsHead` write-down and a second withdrawal — while only the tool path posts a vet fee. The treatment id (`TRT-<herd>-<tick>-copper-<qty>kg`) is also duplicated on a repeat call. One reported dose, two settlements: materially misleading and NAV-destructive, and a repeat of the same call a third time.

**Exact fix.** In `src/farmbench/tools/livestock/registry-livestock-followups.ts#mineralsFollowup` (import block near lines 31-41):
1. Import `copperDoseStampKey` and `MAX_COPPER_DOSE_STAMPS` from `../engine/livestock-nutrition.ts` (as `registry-livestock.ts` already does at lines 86-87).
2. Immediately after resolving `lot` (line 698) and before the poisoning branch, compute `const copperDoseKey = mineralProductId === 'mineral-mix' ? copperDoseStampKey(lotId, state.clock.yearIndex, state.clock.day) : undefined;` and `const copperAlreadyDosed = copperDoseKey !== undefined && (herd.copperDoseStamps ?? []).includes(copperDoseKey);`.
3. If `copperAlreadyDosed`, return an informational `OK` result with `{ herdId, alreadyDosed: true, copperDoseKey, ...mineralStatus(herd, state.clock) }` and `state` unchanged — no second poisoning, no second vet fee. (A plain re-supplement with a safe product must still work; gate only the toxic sheep/cattle-mix pair.)
4. In the `if (poisoning.poisoned)` branch, before `livestock[index] = dosed.herd` (804-805), write the stamp into the committed herd: `copperDoseStamps: [...(herd.copperDoseStamps ?? []), copperDoseKey].slice(-MAX_COPPER_DOSE_STAMPS)` (guarding `copperDoseKey !== undefined`), and pass `copperDoseKey` as `idSuffix` to `applyCopperPoisoning`'s treatment via `recordTreatment` (or post-fix at the call site) so duplicate treatment ids cannot arise.
5. Include `copperDoseKey` and `copperDoseStamps` in the result `data` for observability.
6. Update `lat.md/livestock-systems.md#Nutrition and growth` copper paragraph to state both the minerals and feed paths share one dose stamp. (Documentation change is for a later source-change wave; this audit writes reports only.)

**Positive regression scenario.** Seed 1, `realism_v1`/`individual`, horizon 365; buy a sheep herd (≥8 head), put a `mineral-mix` kg lot in inventory, set it as the herd's active feed lot via `manage_livestock action=feed` with `allowHazard` omitted (feed path refuses and does not stamp), then call `manage_livestock action=minerals` with that `inventoryLotId` and positive `quantityKg` on day 1. End the day. Expected: exactly one `COPPER_TOXICITY` outcome, one total `deathsHead`, one treatment/withdrawal stamp, `copperDoseStamps` contains exactly one `lotId:year-day` key, one vet-fee ledger pair, and no additional health/head change at Night from copper.

**Negative regression scenario.** Same setup, call `manage_livestock action=minerals` twice on the same day with the same lot. Expected after fix: second call is a non-destructive already-dosed `OK` with `state` unchanged; `copperDoseStamps` still has one key, one vet-fee pair, one treatment id. Pre-fix the second call applies a second synchronous poisoning and Night a third.

---

## MC-02 (Medium) — 100-head attribution cap changes sale-gate outcome by detail tier; documented group withdrawal not backed by state

**Symptom.** `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning` has two branches:
- Aggregate/no individuals (lines 809-835): appends a group `TreatmentRecord` with 112 withdrawal ticks and sets `copperAttributionCapped` above 100 head. The sale gate sees a group course → `WITHDRAWAL_BLOCKED` for the whole herd.
- Individual detail (lines 837-903), which is the **only** live mode (`run-config.ts#resolveLivestockDetail` line 139): stamps only the first `markCount = min(sorted.length, 100)` animals with `withdrawalUntil*`, appends **no group treatment**, yet publishes `attributionCapped` and `copperAttributionDisclosure.groupWithdrawalDays`. For a >100-head flock, `saleGateForHerd` (`livestock-cohorts.ts` 1881-1937) returns `COHORT_MIXED_WITHDRAWAL` for an unscoped sale, while a scoped sale naming only the >100 unstamped animals passes — so the documented whole-flock group withdrawal is not backed by any persisted group course. A ≤100-head sheep flock instead gets `WITHDRAWAL_ACTIVE` and the aggregate path gets `WITHDRAWAL_BLOCKED`: three different outcomes for the same dose, selected by detail tier and cap. `src/farmbench/engine/observe-views.ts#herdWithdrawalClocks` (3935-3968) and `src/farmbench/tools/registry/w3-read-tools.ts#foodSafetyStatusTool` (429-452) enumerate treatments only, so individual copper withdrawal is absent from those readouts. `livestockSaleGate` now publishes `attributionCapped`/`attributionCapHead` (lines 316-318, 480-481) — partially resolved — but the underlying state/gate divergence remains.

**Exact fix.** Pick one authoritative attribution policy and make state, gate and disclosure agree:
1. In `applyCopperPoisoning` individual branch, when `sorted.length > COPPER_DOSING_PER_HEAD_CAP`, also append one group `recordTreatment(herd.id, 'copper_toxicity:group:<qty>kg', currentTick, assessment.withdrawalTicks)` (no `animalIds`) so the whole flock carries a persisted group withdrawal; keep the capped per-head stamps as the precise subset. Set `attributionCapped: true` from `herd.head > CAP` (not only `sorted.length > CAP`) so an incompletely materialised flock is still capped.
2. In `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`, when `herd.copperAttributionCapped === true`, treat an unscoped sale as blocked at the longest outstanding copper course even if only 100 individuals are stamped (so an unscoped whole-flock sale cannot pass on `COHORT_MIXED_WITHDRAWAL` alone); keep the distinct `COHORT_MIXED_WITHDRAWAL` code for a genuinely scoped mixed subset.
3. Extend `src/farmbench/engine/observe-views.ts#herdWithdrawalClocks` and the `w3-read-tools.ts#foodSafetyStatusTool` herd readout to include per-animal copper withdrawal stamps (or the new group course) with `enablingTool: manage_livestock action:inspect`, so the countdown is observable at both detail tiers.
4. Alternatively, if the 100-head cap is a deliberate product limitation, delete the `groupWithdrawalDays` claim from `src/farmbench/engine/livestock-nutrition.ts#copperAttributionDisclosure` and from `lat.md/livestock-systems.md#Welfare and husbandry#Disposal compounding and pen recovery actions`, and document that only the stamped subset is withheld — but then fix the gate to refuse whole-flock sales of a capped dosed herd explicitly, never by accident of a partial stamp.

**Positive regression scenario.** Seed 1, `realism_v1`/`individual`, 365 days; buy a 120-head sheep herd, dose with `mineral-mix` via `manage_livestock action=minerals`, then immediately attempt (a) an unscoped live sale and (b) a scoped sale of 20 known-unstamped ids. Expected after fix: (a) refused with a single copper-withdrawal code and `attributionCapped:true`, `withdrawalTicksRemaining` ≈ 112, no head/cash change; (b) also refused (whole-flock group course) or explicitly reported as a capped-attribution disclosure; `get_herd_status` and `get_food_safety_status` show the withdrawal at the herd level.

**Negative regression scenario.** Same herd after 113 ticks. Expected: the group course completes (`isWithdrawalComplete`), both unscoped and scoped sales pass with no `attributionCapped` block, and the disclosure/countdown clear. A 60-head flock dosed identically should be fully blocked at all tiers with `WITHDRAWAL_ACTIVE`-equivalent behaviour.

---

## MC-03 (Low) — Mineral-deficiency alert names an unregistered tool

**Symptom.** `src/farmbench/engine/observe-alerts.ts` lines 3176-3185 emits `domainAlert('mineral:deficiency:<herd>', "call supplement_minerals", 'supplement_minerals')`. `supplement_minerals` appears only as an action alias in `registry-livestock.ts#DIRECT_LIVESTOCK_CHORE_ACTIONS` (line 227) and `registry-livestock-followups.ts#FOLLOWUP_HANDLERS` (line 1611); it is **not** a registered tool name (`livestock.ts#livestockToolEntries` registers only `manage_livestock`/`buy_livestock`), and `ENABLING_TOOL_NAME_ALIASES` (`enabling-tool-aliases.ts` lines 2-6) does not map it. A text-only agent following the hint at tool-call level gets `UNKNOWN_TOOL`.

**Exact fix.** Change `observe-alerts.ts` lines 3178/3183 to `manage_livestock action:minerals` (the registered tool with an embedded action suffix that `validateRegisteredToolReference` parses), and add `supplement_minerals: 'manage_livestock'` plus an action-suffix convention to `ENABLING_TOOL_NAME_ALIASES`. Add the hint to `enablingToolCoverageReport`'s probe list so a future dead hint fails its check.

**Positive regression scenario.** Seed 1 with a herd carrying a real `minerals low` flag; `get_observation` emits `mineral:deficiency` whose `enablingTool` resolves via `validateRegisteredToolReferenceStrict` to registered `manage_livestock` with `action='minerals'`; dispatching that hint with a valid mineral lot succeeds and clears the flag.

**Negative regression scenario.** Alert emitted with the literal `supplement_minerals` as tool name; `enablingToolCoverageReport([hint], isRegistered)` reports `unresolved:['supplement_minerals']`, so the check fails before shipping.

---

## MC-04 (Low) — `assess_mineral_status` mislabels state-derived flags; aliases undeclared

**Symptom.** `src/farmbench/tools/registry/w3-read-tools.ts#assessMineralStatusTool` description (line 500) says "caller-reported deficiency flags marked as reported (not a diagnosis)" and line 535 publishes `basis: 'mineralState flags are caller-reported, not diagnosed'`. Current flags are actually state-derived via `deriveMineralDeficiencies` (`livestock-nutrition.ts` 288-298) and read from persisted state by `mineralStatus`. The output key `reportedDeficiencyFlags` (527) and `severityFromReportedFlags` (528) repeat the stale label. Additionally, `MANAGE_LIVESTOCK_ACTIONS` (`registry-livestock.ts` 3597-3629) and the `manage_livestock` description (`livestock.ts` line 97) advertise `minerals` but not the accepted aliases `mineral`/`mineral_supplement`/`supplement_minerals`/`set_mineral_deficiencies`/`set_deficiencies`/`record_deficiencies`, and `allowHazard` (read at `registry-livestock.ts` 727/747) is absent from `TOOL_ARG_KEYS_BY_NAME`/`COMMON_TOOL_ARG_KEYS`/`AUDITED_TOOL_ARG_KEYS`, so the feed-hazard opt-in is undiscoverable (it still reaches the handler because undeclared keys skip validation — `tool-validation.ts#unsupportedToolArgs` line 151). This is documentation/schema drift only: no caller-forging path is live (stage 3) and no core capability is dead (stage 6).

**Exact fix.** In `w3-read-tools.ts#assessMineralStatusTool`, rename output keys to `deficiencyFlags`/`severityFromState` (keep old keys as aliases during migration) and set `basis: 'state-derived mineral diagnostics from persisted reserve, condition and health'`. In `livestock.ts#manageLivestock` description and `MANAGE_LIVESTOCK_ACTIONS`, list the mineral/deficiency aliases and `allowHazard`; add `allowHazard`/`allow_hazard` to `V3_HANDLER_ARG_KEYS` (or `AUDITED_TOOL_ARG_KEYS['manage_livestock']` with `disposition: 'honoured'`) in `input-schema-fallbacks.ts` so the provider schema and handler surface agree. Add `litres`/`calves`/`litresPerCalf` alongside (legacy colostrum drift noted by the prior colostrum audit is out of this persona's scope).

**Positive regression scenario.** Seed 1, a herd with `inventoryKg < head×0.02×2`; `assess_mineral_status` returns `deficiencyFlags:['minerals low']` and a `state-derived` basis; `exportToolSchemas()` for `manage_livestock` lists `allowHazard` and the mineral aliases; dispatching `manage_livestock action=supplement_minerals ...` and `action=feed allowHazard=true ...` both validate with declared keys.

**Negative regression scenario.** A typo such as `allowHazrd` is rejected by the closed provider schema with a named path; an unknown action alias returns `VALIDATION_ERROR` with `{action}`, confirming no silent-ignore regression under `unsupportedToolArgs`.

---

## Resolved since prior audit (do not re-report as open)

- **Caller-forged deficiency flags — refuted.** Current `deficienciesFollowup` derives flags from state and echoes caller flags in `ignoredArgs`; `mineralStatus`/`mineralBalanceReport` read persisted flags; `clearDeficiencies` is ignored. The engine helper `setMineralDeficiencies` itself accepts arbitrary flags, but both live callers pass only state-derived or already-filtered flags, so no forging path exists. MC-04 is about stale text, not a forging defect.
- **Hazard helpers have no live tick caller — refuted.** `feedHazardTrigger` → `feedHazardLotNotice` → `livestock-tick.ts` line 1474; `assessFeedHazard` → `registry-livestock.ts` line 720; `feedHazardHealthFactor` → `livestock-tick.ts` line 1464; `conditionDrift`/`dailyMortality` have live callers. No open finding.
- **MN-01 partial resolution acknowledged.** `livestockSaleGate` now publishes `attributionCapped`/`attributionCapHead` (lines 316-318, 480-481); the remaining tier-divergence and unbacked group withdrawal are carried once as MC-02, not double counted.
