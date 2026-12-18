# Findings and fixes — worker-safety / PPE farmer

All findings are **source-verified** from the current tree. No tests were run; no dispatcher probe was executed. Severity: Critical (core-loop blocker / state corruption / harness crash / money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

| ID | Severity | Stage | Finding |
|---|---|---|---|
| WS-06 | **High** | 2 | `safety_training` opportunity points at `livestock_safety`, a non-safety credential |
| WS-01 | Medium | 4 | `set_worker_schedule` provider schema hides `shiftHours` / `timeOffDays` / `housing` |
| WS-02 | Medium | 1 | `get_safety_status` omits worker injuries and workers-comp claims |
| WS-05 | Medium | 5 | Two public bin-entry handlers disagree on the air input to the shared engine |
| WS-07 | Medium | 2 | Owner-operated spray/equipment work bypasses certification gates |
| WS-10 | Medium | 5 | Oxygen entry gate can never fire from agent-reachable state |
| WS-08 | Low | 5 | `bin_entry` description overstates denied-entry consequence |
| WS-09 | Low | 1 | `safetyHazardRate` has no live caller but is documented as the incident pricer |

No Critical findings: no core-loop blocker, state-corruption path, harness crash, or money-mint was found on the persona's public path.

---

## WS-06 — High — `safety_training` opportunity steers spend to a non-safety credential

**Evidence (source-verified).** `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES` lines 404–409 define `{id:'safety_training', label:'Train a worker for a safety certification', tool:'train_worker', requires:'an employed worker without a livestock_safety certification', enablingTool:'train_worker'}`; availability (lines 696–701) fires when an employed hand lacks `livestock_safety`; relevance/exposure cases at lines 781, 950–951, 1015. `src/farmbench/tools/registry/labor-training.ts#laborTrainingToolEntries` lines 64–113 route `train_worker certification=...` to `attemptCertification`, whose allowlist `src/farmbench/engine/workforce.ts#CERT_EXAM_IDS` (line 1180) includes `livestock_safety`. But `src/farmbench/engine/safety.ts#SAFETY_CERTIFICATIONS` (line 62) contains only `sprayer_applicator`, `cdl`, `equipment_training`, `wps_handler`; `isSafetyCertified` (line 40) and every gate (`registry-work-order-activation.ts` lines 367–402, 516–532; `scheduler/index.ts#operatorQualifiedForOperation` lines 367–372) use that four-id set. **`livestock_safety` grants no injury-rate discount and clears no safety gate.** The only other safety lever, `buy_ppe`, is correct. The lever is materially misleading on the persona's central mechanic and the 6,000c exam is wasted spend.

**Exact fix.** In `src/farmbench/engine/profit-opportunities.ts`:
- Change the `safety_training` entry to `tool:'manage_workforce'`, `enablingTool:'manage_workforce'`, label `'Certify a worker for a paid safety credential (6,000c seeded exam)'`, and `requires:'an employed worker missing one of sprayer_applicator / cdl / equipment_training / wps_handler'`.
- Change its availability case (lines 696–701) to test `SAFETY_CERTIFICATIONS.some(c => !(worker.certifications ?? []).includes(c))` (import from `engine/safety.ts`), not `livestock_safety`.
- Update the relevance case (~line 781) and the `AVAILABILITY_CASE_IDS`/relevance-coverage sets (lines 950–951, 1015) consistently so `assertOpportunityRelevanceCoverage` still passes.
- Keep `livestock_safety`/`vet_assistant` as genuine *skill* credentials (they map to `stockperson` in `#certExamPassProbability`); do not delete them.

**Positive regression.** With an employed worker who holds none of the four safety certs, `visibleProfitOpportunities` emits `safety_training` with `tool='manage_workforce'`; calling `manage_workforce action=certify certification=sprayer_applicator` grants a cert that `isSafetyCertified` recognises and the Night `rollInjury` 0.5 discount applies.

**Negative regression.** A worker holding all four safety certs (even without `livestock_safety`) produces no `safety_training` opportunity. A forged `train_worker certification=sprayer_applicator` still charges the exam and obeys the seeded pass/cooldown — no direct credential grant.

---

## WS-01 — Medium — `set_worker_schedule` provider schema hides rotation/rest arguments

**Evidence (source-verified).** Handler `src/farmbench/tools/registry/labor.ts#laborToolEntries` lines 952–1041 reads `shiftHours`, `timeOffDays`, `housing` and writes them onto `state.labour.workers[]`. `src/farmbench/tools/input-schema-fallbacks.json#tools.set_worker_schedule` *does* list `shiftHours`, `timeOffDays`, `housing` (and `escalationContact`). But `src/farmbench/tools/registry.ts#fallbackInputSchema` (line 435) calls `mutationToolArgKeys` (line 392), which keeps a key only if `argWords(key)` intersects `argWords(description + name + action)`. The description (`labor.ts` lines 950–951) mentions only `escalationContact`; `shift`/`hour`, `time`/`off`/`day`, and `housing` are absent, so all three are dropped from the exported `inputSchema`; `exportToolSchemas` (line 1157) publishes that narrowed schema. `validateToolArgs` (`runner/tool-validation.ts` line 252) does **not** reject them at dispatch: it validates against the broader domain-wide `validationInputSchema` built by `registry.ts#validationSchemaFor` (line 260) from `VALIDATION_ARG_KEYS` (line 638), which includes these keys via `TOOL_ARG_KEYS_BY_NAME`. So a caller that already knows the keys can still dispatch them — the gap is provider discoverability, i.e. hidden state/material friction, not a dispatch rejection. This blocks the persona's crew-rotation and rest lever: `labor-system.ts#dailyLaborCycle` (line 164) caps hours at `shiftHours × 1.5`, and `rollInjury` (line 245) needs ≥6h (strain) / ≥8h (general) to fire.

**Exact fix.** In `src/farmbench/tools/registry/labor.ts`, expand the `set_worker_schedule` description to name the three live keys, e.g.:
`Set a worker schedule: shiftHours (0-12] caps the 1.5x daily hours band, timeOffDays (0-60 integer) marks approved leave, housing (provided|none), plus an optional escalationContact ...`. No handler change needed — `mutationToolArgKeys` will then retain them. Optionally add an explicit `TOOL_ARG_KEYS_BY_NAME['set_worker_schedule']` entry in `input-schema-fallbacks.ts` if a typed schema (number bounds/enums) is desired.

**Positive regression.** `exportToolSchemas()` entry for `set_worker_schedule` has properties `shiftHours`, `timeOffDays`, `housing`; a native call with `shiftHours:6, timeOffDays:2` changes the worker fields and reduces `dailyLaborCycle.cappedHours`, and `workerAvailable` refuses the hand on leave.

**Negative regression.** `shiftHours:0`, `shiftHours:13`, non-integer `timeOffDays`, and `housing:'bunkhouse'` are rejected with `VALIDATION_ERROR` and no state change (handler lines 960–1008).

---

## WS-02 — Medium — `get_safety_status` does not disclose worker injuries or workers-comp claims

**Evidence (source-verified).** `src/farmbench/tools/registry/observe.ts#observeToolEntries` lines 1452–1497 returns `hazards` (incident count), `ppeStock`, `ppe`, `heatFactor`, `strainExposure[]`, `enablingTool:'buy_ppe'`, `requiredCertifications`, `workers[]` (cert coverage), and `recentNotices` filtered to `SAFETY_INCIDENT`, `ROAD_RESTRICTED`, `LABEL_VIOLATION`, `REGULATORY_BLOCK`. It never reads `worker.injury`, `worker.illness`, `daysRemaining`, or comp-claim costs. Those exist: `src/farmbench/engine/labor-system.ts` lines 838–861 set `worker.injury` and emit `WORKER_INJURY`; lines 1017–1058 post comp claims and emit `WORKER_COMP_CLAIM`; `observe-alerts.ts#noticeEnablingTool` line 4509 maps `WORKER_INJURY→hire_worker`. So an agent using only the dedicated safety status tool cannot see injury counts, lost days, or comp cost, and its `recentNotices` filter actively excludes those codes. WSP-6 (PPE/heat/strain disclosure) is resolved; this is the remaining slice.

**Exact fix.** In `observe.ts#observeToolEntries` `get_safety_status` handler:
- Add `workerInjuries: (state.labour?.workers ?? []).filter(w => w.injury).map(w => ({workerId:w.id, kind:w.injury!.kind, severity:w.injury!.severity, daysRemaining:w.injury!.daysRemaining}))`.
- Add `workerIllnesses` similarly from `worker.illness`.
- Add `compClaimsCents` from the `WORKER_COMP_CLAIM` notices for the current year (parse the posted amount) or from a persisted seam; add `recentNotices` codes `WORKER_INJURY`, `WORKER_ILLNESS`, `WORKER_COMP_CLAIM` to the filter.
- Update the tool description in the same entry to state that injuries/claims are included.

**Positive regression.** After a seeded Night injury, `get_safety_status` returns a `workerInjuries` row with positive `daysRemaining` and a `WORKER_INJURY` notice; the entitlement to `rest_until_fit` / `hire_worker` is discoverable from that result.

**Negative regression.** On a fresh opening with no injuries, `workerInjuries` and `compClaimsCents` are empty/0 and no injury notice appears; the call stays read-only (`state` identity) and phase `*`.

---

## WS-05 — Medium — `bin_entry` and `manage_storage action=enter_bin` feed different air into `performBinEntry`

**Evidence (source-verified).** Both handlers call `src/farmbench/tools/registry/infrastructure.ts#resolveBinEntryInput` and `src/farmbench/engine/bin-entry.ts#performBinEntry` (operations.ts lines 672–699; storage.ts#enterBin line 1042), and the gate logic is shared. But `operations.ts` line 679 passes `{airTemperatureC: weatherForRunDay(...).tMaxC, relativeHumidityPct: weather.relativeHumidityPct}` while `storage.ts#enterBin` line 1041 passes `storageAirForDay({}, storageWeather(state, seed))`, which uses `(tMinC+tMaxC)/2` (`engine/storage-logistics.ts#storageAirForDay` lines 282–312, fallback 20 °C). `get_bin_safety_status` (`infrastructure.ts` line 537) also uses the mean. `performBinEntry` uses `lot.grainTemperatureC ?? air.airTemperatureC` for `binDustFireRisk` and stamps missing atmosphere from `air` (lines 216–241). Therefore, on a lot with no persisted atmosphere, the two public handlers compute different dust/fire risk, apply the 10%/2% loss at different thresholds, and persist different `grainTemperatureC`; the pre-entry readout (`get_bin_safety_status`) also disagrees with the executed `bin_entry` risk. This is a genuine executor/observer parity defect, not just cosmetic.

**Exact fix.** Extract one shared resolver (e.g. `binEntryAirForDay(state, context)` in `engine/bin-entry.ts`) and use it from all three sites; recommended basis is the mean daily air from `storageAirForDay({}, storageWeather(...))` so observation and execution agree. Specifically: change `operations.ts#bin_entry` lines 679–694 to build air via `storageAirForDay({}, {tMinC:weather.tMinC,tMaxC:weather.tMaxC,relativeHumidityPct:weather.relativeHumidityPct})`; leave `storage.ts#enterBin` line 1041 and `infrastructure.ts` line 537 on the same helper. Alternatively make both use `tMaxC` — the requirement is one authority, not a particular value. Add a regression test asserting the two handlers produce identical `dustFireRiskIndex`, atmosphere stamps and ledger loss for the same lot/day/seed.

**Positive regression.** For a lot without a grain-temperature stamp, entering via `bin_entry` and via `manage_storage action=enter_bin` on the same day/seed yields the same `dustFireRiskIndex`, the same persisted `grainTemperatureC`, and the same `losses`/`inventory` posting; `get_bin_safety_status` shows the same risk as execution.

**Negative regression.** Caller-supplied `airTemperatureC`/`grainTemperatureC`/`oxygenPct` are still ignored and echoed in `ignoredArgs`; a denied entry still posts no ledger cost and records `BIN_ENTRY_DENIED`.

---

## WS-07 — Medium — Owner-operated spray/equipment work bypasses certification gates

**Evidence (source-verified).** `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` line 282 short-circuits `W-owner` to `return true` for every non-haul operation (only fatigue and the CDL gate apply). `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` places the `sprayer_applicator`, WPS `evaluateWorkSafety`, `spray_hand` specialty, generic machine PPE and CDL checks inside the hired-worker branch (`worker !== undefined`, lines ~330–415, 438–456, 490–512); only the spray-specific `applicator_respirator` gate (lines 516–532) applies to the owner. `src/farmbench/engine/safety.ts#evaluateWorkSafety` line 83 says spraying needs a licensed applicator, and `get_safety_status` advertises four `requiredCertifications`, but an owner can spray and operate equipment with none. Meanwhile the owner *is* blocked from long haul with empty certifications (CDL gate, lines 290–295), so the policy is internally inconsistent. This is a partial safety gate / hidden exemption, not a crash or mint.

**Exact fix.** Make the owner policy explicit and enforce it in both places: in `scheduler/index.ts#operatorQualifiedForOperation`, replace the `return true` for non-haul owner operations with an owner-cert seam check for `spray`, `pesticide_handling` and `equipment_operation` (e.g. `state.workerSeams` entry for `W-owner` carrying `certifications`, initialised empty); in `registry-work-order-activation.ts`, evaluate `evaluateWorkSafety` for the owner too, using that seam, and return `NOT_CERTIFIED` / `REGULATORY_BLOCK` with `enablingTool` naming the credential path (hire a hand and `manage_workforce action=certify`, since owners cannot take the exam today). If the product decision is instead "owner is certified by role", stop advertising a universal applicator requirement in `safety.ts#evaluateWorkSafety` and in `get_safety_status`'s `requiredCertifications`, and document the exemption.

**Positive regression.** A spray work order bound to `W-owner` with no owner credential is refused at activation with `NOT_CERTIFIED`; after granting the owner an applicator credential through the chosen seam, the order binds and the WPS gate clears.

**Negative regression.** An owner haul beyond `FARM_CDL_EXEMPT_MILES` remains `REGULATORY_BLOCK` with empty certifications; a certified hired sprayer still binds (no regression to the hired path).

---

## WS-10 — Medium — Oxygen entry gate can never fire from agent-reachable state

**Evidence (source-verified).** `src/farmbench/engine/bin-entry.ts#resolveBinEntrySafety` lines 65–73 take oxygen from `extendedSystems.binEntrySafety.oxygenPct` and otherwise use `BIN_ENTRY_SAFE_OXYGEN_PCT = 21` (line 39). A repository-wide search for writers of `binEntrySafety.oxygenPct` finds none in `src/farmbench` — only `standbyObserverId` is written by `src/farmbench/tools/registry/storage.ts#assignBinObserver` (line 1106). `resolveBinEntryInput` (`infrastructure.ts` line 83) accepts a caller `oxygenPct` only to echo/ignore it, never to persist it. `drying.ts#binEntryAllowed` line 1871 can refuse below 19.5%, but in an agent run the value is always 21, so that branch is unreachable. `get_bin_safety_status` advertises `oxygenSource` (`persisted_probe` / `engine_safe_air_default`), implying a measurable reading. The advertised oxygen gate is effectively inert for providers.

**Exact fix.** Either (a) add a registered, paid probe tool (e.g. `manage_storage action=bin_probe` with a closed `lotId` and a seeded/catalog-bounded reading) that persists `binEntrySafety.oxygenPct` for the lot/day, with an enabling tool surfaced when a bin is flagged unsafe; or (b) if oxygen measurement is intentionally out of model scope, label the oxygen row in `get_bin_safety_status` as `advisoryOnly`/`basis:'engine_safe_air_default'` and stop describing it as an enforced gate in `operations.ts#bin_entry` (`lat.md/environmental-systems.md` line 49 should be updated in the same change by the docs owner — this audit does not edit docs).

**Positive regression.** After a paid probe persists `oxygenPct:18`, `get_bin_safety_status` reports `oxygenSource:'persisted_probe'` and `bin_entry` returns `ENTRY_DENIED` with reason `oxygen below 19.5%` and no loss posting.

**Negative regression.** A caller-supplied `oxygenPct:5` without a persisted probe is echoed in `ignoredArgs` and cannot by itself deny or allow entry; a fresh opening still uses 21% safe air.

---

## WS-08 — Low — `bin_entry` description overstates denied-entry consequence

**Evidence (source-verified).** `src/farmbench/tools/registry/operations.ts` line 671 says "a denied entry records a safety incident". `src/farmbench/engine/bin-entry.ts#performBinEntry` lines 242–263 instead emits a `BIN_ENTRY_DENIED` notice with reasons and deliberately does **not** call `src/farmbench/engine/safety.ts#recordSafetyIncident` (which increments `state.safety.incidents` and books 5,000c). The fail-safe behaviour is reasonable; the advertised consequence is wrong, which can mislead an agent's injury-cost accounting.

**Exact fix.** Change the description to "a denied entry records a `BIN_ENTRY_DENIED` notice with reasons and no incident cost". Do not add `recordSafetyIncident` to the denial path (that would penalise the safe outcome).

**Positive regression.** Provider schema description and handler result agree: a denied entry yields code `ENTRY_DENIED`, a `BIN_ENTRY_DENIED` notice, unchanged `state.safety.incidents`, and zero new ledger postings.

**Negative regression.** An allowed high-risk entry still posts the dust/fire loss and sets `smoke_damaged` (no behaviour change).

---

## WS-09 — Low — `safetyHazardRate` documented as the incident pricer but has no live caller

**Evidence (source-verified).** `lat.md/environmental-systems.md` line 47 cites `src/farmbench/engine/safety.ts#safetyHazardRate` as pricing incidents. The function (safety.ts line 21) delegates to `#applyCertifiedDiscount` and has callers only in `src/farmbench/public/engine.ts` / `engine-operations.ts` / `api-manifest.json` re-exports — no engine or tool call site. The live Night path is `src/farmbench/engine/safety-system.ts#safetyIncidentRate` (line 7), called by `labor-system.ts#rollInjury` line 287. This is localized documentation/helper drift, not a broken loop.

**Exact fix.** Either (preferred) make `recordSafetyIncident` callers price through `safetyHazardRate` where a certified discount is intended, or mark `safetyHazardRate` explicitly as an advisory/public compatibility helper in its JSDoc and correct the `lat.md` backlink in a separate docs change (this audit does not edit docs).

**Positive regression.** A grep of engine/tool call sites shows either a live caller of `safetyHazardRate`, or the helper's JSDoc states it is advisory and unused by settlement.

**Negative regression.** `safetyIncidentRate` remains the single Night roll pricer with the certified 0.5 discount and PPE clamp; no double discount is introduced.

---

## Resolved since prior audit

Historical leads from the prompt's "Current implementation notes" re-derived from current source; none established by a prior report (the target folder did not exist).

| Lead | Current status | Evidence |
|---|---|---|
| WSP-8 — `advanceOwnerWellbeing` wrapper with live Night callers | **Resolved** | `src/farmbench/engine/wellbeing-system.ts#advanceOwnerWellbeing` (line 66) wrapped by `labor-system.ts#advanceOwnerWellbeingTick` (line 381) with live Night calls at lines 626 and 1172 |
| WSP-2 — safety-inspection registrations | **Resolved** | `labor.ts` lines 2136 (`schedule_safety_inspection`) and 2217 (`complete_safety_inspection`); engine `safety.ts#scheduleSafetyInspection#completeSafetyInspection` |
| WSP-4 — `rollInjury` folds PPE/certification | **Resolved** | `labor-system.ts#rollInjury` lines 261–288 (`isSafetyCertified`, `ppeStatus(...).factor`, `safetyIncidentRate`, `ergonomicInjuryRate`) |
| WSP-6 — `get_safety_status` discloses PPE/heat/strain + enabling tool | **Resolved** | `observe.ts` lines 1456–1479 (`ppeStock`, `ppe`, `heatFactor`, `strainExposure`, `enablingTool:'buy_ppe'`) |
| Bin-entry parity via `performBinEntry` | **Resolved for gate logic; partial for air input** | both handlers call `performBinEntry`; residual split is WS-05 |
| WSP-7 — `safety_training` and `buy_ppe` levers exist in `PROFIT_OPPORTUNITIES` | **Exists (resolved as presence); new defect WS-06** | `profit-opportunities.ts` lines 403–415, availability 696–708 |
| WS-03 — `set_worker_schedule` schema gap | **Still open → WS-01** | handler reads keys; `registry.ts#mutationToolArgKeys` drops them from provider schema |
| WS-04 — `get_safety_status` no injuries/comp claims | **Still open → WS-02** | `observe.ts` lines 1488–1496 notice filter omits those codes; no injury fields |
