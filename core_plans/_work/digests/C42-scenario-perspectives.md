# Digest C42 - scenario-perspectives
Scope: 1 audit (agent-readiness-v6/worker-safety-ppe-farmer). Severity totals: C0 H1 M8 L7 I0.
Audits digested: worker-safety-ppe-farmer

Audit path: `prompt_results/agent-readiness-v6/worker-safety-ppe-farmer` (findings WS-01..WS-16; WS-01/WS-02 preserved from a prior run and re-verified). Fixed setup: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**; every finding is **source-verified** from code reading unless labelled otherwise. No finding in this audit carries a non-source evidence class.

Cluster map: P1 -> K1 (schema drift, the only High), K2 (bin-entry authorities), K3 (safety readouts); P2 -> K4 (oxygen seam), K5 (PPE lifecycle), K6 (strain hours), K7 (filing penalty), K8 (PPE account), K9 (train_worker doc). K1 is the widest defect (4 tools); K2 and K3 are the next most actionable because they change persisted state or hide the scenario outcome.

## Clusters
### K1. Provider-visible tool schemas silently drop handler arguments the description never names (H1 M2 L2; 5 findings across 1 audit)
- Root cause: For tools with no hand-written `inputSchema`, `fallbackArgKeysFor` keeps only argument words mentioned in the tool description. Handlers read keys (and the dispatch-only `validationInputSchema` accepts them) that the description omits, so the published provider contract does not admit the tool's advertised capability while direct dispatch still works. One of the four affected tools (`manage_storage action=enter_bin`) additionally reaches `UNKNOWN_LOT` because the lot id never survives schema filtering.
- Modules/files: tools/registry.ts#TOOL_REGISTRY (787-848), #mutationToolArgKeys (347-368); tools/input-schema-fallbacks.ts#fallbackArgKeysFor (1411-1430); registry/labor.ts (set_worker_schedule entry 956-1056); registry/storage.ts (manage_storage description 2292-2298, handler 2374-2376); registry/compliance.ts (buy_ppe 955-980); registry/workforce.ts (description 41-42, roster 92-128); engine/bin-entry.ts (195-203).
- Representative findings: `worker-safety-ppe-farmer#WS-03` - `set_worker_schedule` cannot change shifts, time off or housing through the provider schema; `worker-safety-ppe-farmer#WS-07` - `manage_storage action=enter_bin` cannot name a lot through the provider schema; `worker-safety-ppe-farmer#WS-11` - `buy_ppe` cannot set a quantity through the provider schema; `worker-safety-ppe-farmer#WS-12` - `manage_workforce action=roster` loses its task, assignees and interval arguments
- Detail: WS-03 leaves only `worker_id` and `escalation_contact` visible while `shiftHours`, `timeOffDays` and `housing` are filtered; WS-11 filters `quantity` because the description never names it (fix: name it or add a typed schema); WS-12 leaves `roster` calling `isCareTask('')` and returning `VALIDATION_ERROR` for a schema-conforming caller; the parallel `bin_entry` tool keeps `lot_id` because its description names the lot, so the two public entry paths are not at parity.
- Fix sketch: Add `HANDLER_ARG_KEY_MAPS` entries (or hand-written typed schemas, mirroring `repair_machine`) for these tools, and name the arguments in the descriptions; WS-07 needs `lotId`/`lot_id` and `structureId` described so `performBinEntry` receives a lot.
- Acceptance: `exportToolSchemas()` declares the handler keys and a call with `shiftHours: 10` changes `worker.shiftHours`, `buy_ppe quantity=3` creates a 3-unit line, and `roster task=dairy assignees=['W-1'] intervalDays=2` books the duty; out-of-range values (`shiftHours: 13`, `quantity: 0`) are still refused with `VALIDATION_ERROR` with the worker row unchanged, and an unknown care task or lot id is still refused.
- Priority: P1 - agents cannot use advertised capabilities through the published contract; four tools affected (WS-03 is the only High).

### K2. Bin-entry safety authorities disagree across preview, entry and storage handlers (M2; 2 findings across 1 audit)
- Root cause: The bin-entry handlers and preview compute air temperature differently - `bin_entry` uses `tMaxC`, while `enter_bin` and `get_bin_safety_status` use the tMin/tMax mean via `storageAirForDay` - so the same lot on the same day previews one dust/fire risk and settles another, and the entry persists a different `grainTemperatureC` that later feeds the Night heating pass and the sale-grade gate (on a hot day `tMaxC` exceeds the mean, so entry risk is under-previewed). Separately, `bin_entry`'s description promises a safety incident on denial, but the denial path deliberately files only a `BIN_ENTRY_DENIED` notice and avoids the 5,000c incident cost.
- Modules/files: registry/operations.ts (652-662 air, 639-640 description); registry/storage.ts (1030-1035); registry/infrastructure.ts#get_bin_safety_status (506-521); engine/storage-logistics.ts (286-316); engine/bin-entry.ts (250-271); engine/safety.ts#SAFETY_INCIDENT_COST_CENTS (156).
- Representative findings: `worker-safety-ppe-farmer#WS-05` - the two bin-entry handlers and the preview use different air temperatures; `worker-safety-ppe-farmer#WS-06` - `bin_entry`'s description promises a safety incident that the code deliberately does not record
- Fix sketch: Pick one authority (`storageAirForDay` with the run weather) and have all three callers use it, passing the same `air` into `performBinEntry` from both handlers; correct the `bin_entry` description to "a denied entry records a denial notice with reasons (no incident cost)" - or call `recordSafetyIncident` only if a charge is intended, which the code comment argues against.
- Acceptance: the preview risk index equals the recorded `dustFireRiskIndex` for the same lot and day on both handlers, and after a denied entry the description's claims match the payload (`BIN_ENTRY_DENIED`, no incident cost, `hazards` unchanged); on a day with tMin = tMax all three remain equal, and an allowed high-risk entry still produces the dust/fire loss.
- Priority: P1 - a persisted lot temperature is written from an inconsistent basis and the tool contract lies to the agent.

### K3. Safety readouts and notices do not surface worker injury/comp state or the right enabling tool (M1 L2; 3 findings across 1 audit)
- Root cause: `get_safety_status` reports `state.safety.incidents` (bumped only by infrastructure dust paths) and filters out `WORKER_INJURY` from `recentNotices`, so the persona's core outcome - a hand injured, 2-4 days out of the schedule, with a comp claim - is invisible in the dedicated safety readout even though the injury writers persist it on the worker view and in `labourManagement.injuries`. Downstream, the injury notice points at `hire_worker`, and the safety readout hardcodes `buy_ppe` as the enabling tool regardless of the dominant hazard (missing certification, heat, strain).
- Modules/files: registry/observe.ts (1440-1496, notice filter 1484-1492, enabling tool 1475); engine/labor-system.ts (843-877 injury `WORKER_INJURY` notice, `labourManagement.injuries`, comp claim); engine/observe-views.ts (4122); engine/observe-alerts.ts (3903 `WORKER_INJURY: 'hire_worker'`).
- Representative findings: `worker-safety-ppe-farmer#WS-04` - `get_safety_status` does not report worker injuries or claims; `worker-safety-ppe-farmer#WS-16` - an injury notice points at `hire_worker` as its enabling tool; `worker-safety-ppe-farmer#WS-01` - `get_safety_status` hardcodes `buy_ppe` as the enabling tool
- Detail: the recovery path for an injured hand is rest/reassignment (`rest_worker`, `set_worker_schedule`, `delegate_work_order`), not hiring; for WS-01 the audit suggests a precedence-ordered `enablingTools` list (missing cert -> `train_worker`/`manage_workforce`; high heat/strain -> `set_worker_schedule`/`rest_worker`; high PPE factor -> `buy_ppe`).
- Fix sketch: Add worker injury/illness days remaining, the persisted `labourManagement.injuries` count and `compClaimsCents` to `get_safety_status`, and include `WORKER_INJURY`/`WORKER_COMP_CLAIM` in `recentNotices`; map `WORKER_INJURY` to `rest_worker`; derive the tool from the dominant hazard.
- Acceptance: after a Night injury the status shows the worker, kind and days remaining, and the injury notice resolves `enablingTool: 'rest_worker'` (still naming the injured worker id); a hot day with full PPE and no certs returns the certification/heat tool while empty PPE with low heat still returns `buy_ppe`; a healthy crew reports no injury rows and a non-injury notice still does not appear in the safety notice list.
- Priority: P1 - orienting through the documented safety tools hides the main scenario outcome.

### K4. The persisted oxygen-probe seam has no writer (M1; 1 finding across 1 audit)
- Root cause: `resolveBinEntrySafety` prefers a persisted probe reading, but no tool or Night pass ever writes `oxygenPct` (or `harnessLotId`) to `binEntrySafety` - the only writer sets `standbyObserverId` - so the oxygen gate is permanently the `BIN_ENTRY_SAFE_OXYGEN_PCT = 21` default and the "probe-measured oxygen is authoritative" contract is a declared field without a live producer.
- Modules/files: engine/bin-entry.ts#BinEntrySafetyState (24-38, 63-75); registry/storage.ts (1096-1099).
- Representative findings: `worker-safety-ppe-farmer#WS-08` - the persisted oxygen-probe seam has no writer
- Fix sketch: Add a metered probe action (e.g. `manage_storage action=probe_bin_oxygen` or an infrastructure inspection tool) that writes a bounded reading with cost/sensor state, or delete the seam and document the constant.
- Acceptance: after a probe the resolved source is `persisted_probe` with the recorded value; with no probe the source stays `engine_safe_air_default` and the gate uses 21.
- Priority: P2 - dead seam, no exploit, but the entry gate never reflects a real atmosphere.

### K5. PPE stock is a one-time permanent buffer with no allocation model (M1 L1; 2 findings across 1 audit)
- Root cause: The spray gate only requires `usablePPEQuantity(...) >= 1` although the quantity helper caps at employed headcount and `ppeHazardFactor` scales by coverage, so one applicator respirator clears spray for a six-hand crew even though only one sixth is protected (lat.md says the stock "covers the working crew"). Stock is also a permanent merged count with no depletion, expiry or per-incident consumption, so after one purchase the hazard factor stays reduced forever and the PPE strategy has a one-time cost and no ongoing decision.
- Modules/files: engine/labour-compliance.ts#sprayPPEStocked (213-220), #buyPPE (486-560), #ppeHazardFactor (184-204); tools/registry-work-order-activation.ts (513-529 gate).
- Representative findings: `worker-safety-ppe-farmer#WS-09` - the spray PPE gate accepts one respirator for the whole crew; `worker-safety-ppe-farmer#WS-02` - PPE stock never depletes, expires or is consumed
- Fix sketch: Require allocated units >= hands that can bind (employed hands plus owner) using `usablePPEQuantity`, report the shortfall in the refusal data; add seasonal expiry or per-incident consumption of the relevant line in the Night pass and surface remaining life in `ppeStatus`.
- Acceptance: one respirator with three employed hands refuses spray with `PPE_REQUIRED` and `requiredUnits: 4` while four respirators pass, and an incident consumes a unit so the factor rises until restocked; an owner-only farm still passes with one respirator and a quiet year with no expiry rule leaves stock and factor unchanged.
- Priority: P2 - the safety gate under-enforces protection; a depth/lifecycle gap rather than a hard exploit.

### K6. Strain exposure is projected from the configured shift, not hours worked (M1; 1 finding across 1 audit)
- Root cause: `workerStrainExposure` projects the 6 h ergonomic threshold from `worker.shiftHours`, while the Night roll uses actual hours worked (`approxDayHours` from `cycle.cappedHours` or accrued pay). Rotating a hand onto a short day - the persona's main mitigation - therefore does not change the reported strain rate; only changing the shift setting does, and preview and roll use different inputs.
- Modules/files: engine/safety-system.ts#workerStrainExposure (42-67, `worker.shiftHours` at 61); engine/labor-system.ts (825-854).
- Representative findings: `worker-safety-ppe-farmer#WS-10` - strain exposure is projected from shift length, not hours worked
- Fix sketch: Pass hours actually worked today (`operatorHoursWorkedOnDay(state, workerId, absoluteRunDay(...))` plus chore hours) into `workerStrainExposure`, keeping `shiftHours` as a separate bound field.
- Acceptance: a 4 h day reports 0 strain (below threshold) even with a 12 h shift and a 10 h day reports positive; a worker with no work today reports 0 strain but still reports its shift bound.
- Priority: P2 - preview and roll disagree; the mitigation an agent would try appears not to work.

### K7. Two Night authorities price the unfiled filing obligation differently, and filing can double-charge (M1; 1 finding across 1 audit)
- Root cause: Labour compliance and payroll Night both charge against the same marker `labour_filing_unfiled:<year>:<id>` but with different amounts. Labour runs before finance (`CANONICAL_SYSTEM_ORDER`): with a labour-compliance seam present, labour charges the full compounding `compliancePenaltyCents` and sets the marker, so finance is dead; with no seam, labour returns early and finance charges only 2-4 days of `labourFollowUpPenaltyCents`. The finance charge also writes no obligation record, so a later `fileLabourFiling` sees `priorChargedCents = 0` and charges the full late penalty again.
- Modules/files: engine/labour-compliance.ts#advanceLabourComplianceNight (411-461; early return 375-377; filing prior-charge read 302-313); engine/finance/payroll-night.ts (34-90); engine/tick.ts#CANONICAL_SYSTEM_ORDER (33-50).
- Representative findings: `worker-safety-ppe-farmer#WS-15` - two Night authorities price the unfiled filing obligation differently, and filing can double-charge
- Fix sketch: Keep one charging authority (delete the unfiled loop from `payrollPenaltyNight` or from `advanceLabourComplianceNight`), have whichever charges write a `LabourObligationRecord` so filing settles the remainder exactly once, and cap `prior + remaining + followUp` at `penaltyCapCents`.
- Acceptance: after a Night charge, filing costs `fullPenalty - charged` and the year's total equals `min(cap, ...)`; filing before the due day charges nothing and posts no obligation.
- Priority: P2 - a real double-charge path but a narrow trigger.

### K8. Consumable PPE posted to the capital equipment account (L1; 1 finding across 1 audit)
- Root cause: PPE purchase cost is posted to the capital `equipment` account, which machinery disposal-gain paths read via `machineBookValueCents`, so safety purchases inflate a capital balance that nothing consumes - PPE is a consumable stock, not a machine.
- Modules/files: engine/labour-compliance.ts (530-538); engine/machinery.ts#machineBookValueCents (1996-2011).
- Representative findings: `worker-safety-ppe-farmer#WS-14` - consumable PPE is posted to the capital `equipment` account
- Fix sketch: Post to an expense/consumables account (or an inventory account if PPE stock is meant to be an asset).
- Acceptance: a PPE purchase leaves the `equipment` balance unchanged and posts to the chosen account; machinery book value and disposal gains are unchanged before and after the purchase.
- Priority: P2 - accounting correctness, small amounts.

### K9. `train_worker` description contradicts its exam behavior (L1; 1 finding across 1 audit)
- Root cause: The description says a certification is not granted, but the handler calls `attemptCertification` and can grant the cert.
- Modules/files: registry/labor-training.ts (30-31 description; 64-114 handler).
- Representative findings: `worker-safety-ppe-farmer#WS-13` - `train_worker`'s description says a certification is not granted, but it runs the exam
- Fix sketch: Correct the description (or reject `certification` and route it to `manage_workforce`).
- Acceptance: the description matches the observed result for both a pass and a fail; plain training still costs 125 and grants 0.1 skill.
- Priority: P2 - documentation only.

### Finding inventory (all 16 ids -> cluster)
- WS-01 (Low, prior) -> K3; WS-02 (Low, prior) -> K5; WS-03 (High) -> K1; WS-04 (Medium) -> K3; WS-05 (Medium) -> K2; WS-06 (Medium) -> K2; WS-07 (Medium) -> K1; WS-08 (Medium) -> K4; WS-09 (Medium) -> K5; WS-10 (Medium) -> K6; WS-11 (Low) -> K1; WS-12 (Low) -> K1; WS-13 (Low) -> K9; WS-14 (Low) -> K8; WS-15 (Medium) -> K7; WS-16 (Low) -> K3.
- Every finding is evidenced by file:line citations in the audit, so all are source-verified; none are labelled runtime-probed.

## Cross-cutting root causes
- Provider schema is derived from description prose - K1; the same "contract does not match code" pattern recurs as WS-06 in K2 and WS-13 in K9.
- Safety state lives in writers the safety readout does not read - K3 (injury writers), K4 (oxygen seam), K6 (actual hours).
- PPE is treated as a scalar stock without allocation or lifecycle - K5, K8.
- Split authorities over one persisted value or marker - K2 (air temperature), K6 (shift vs worked hours), K7 (unfiled marker).
- Provider filtering is contract-only: `validationInputSchema` still accepts the dropped keys, so direct dispatch and provider callers see different behaviour - K1.

## Backlog overlap hints
- labour-system / safety gates - likely overlaps CORE_BACKLOG modules: B073 (labour-hour valuation), B161 (the full labour system is engine-owned), B799/B805 (wage bands, fatigue, injury calibration and welfare math), B803 (payroll penalties and workers' comp math), B835 (safety gate rules).
- tool plumbing / registry schema - no dedicated backlog id found for argument-schema drift; nearest are the engine-owned enforcement notes B397 (bin-entry safety enforcement) and B378 (storage blocking rules). Probably new core work.
- storage-logistics (bin entry) - B397 (bin-entry safety enforcement is engine-side), B395 (silo heating fixed 25 C assumption), B244 (storage and spoilage model).
- drying / storage (oxygen probe) - B403 (automation purchase schema may lack dryer-specific targeting), B238 (drying, heat-damage and storage-rot models), B084/B929 (bin capacity/aeration).

## Context notes
- Only audit in the chunk: agent-readiness-v6/worker-safety-ppe-farmer, 16 findings (WS-01..WS-16). Counts line reads Critical 0, High 1, Medium 8, Low 7 (= 16) and matches the per-finding severity tags.
- All 16 findings are static source re-derivations; no runtime probe was run, so the described mischarges and schema drops are read-path claims, not reproduced.
- Severity inconsistency: none inside this audit; WS-02/WS-01 are Low while WS-09 (same PPE subsystem) is Medium.
- Owner decisions implied: WS-06 (charge an incident or keep the safe denial notice), WS-08 (add an oxygen probe or delete the seam), WS-13 (grant certifications in `train_worker` or route to `manage_workforce`), WS-09 (whether PPE coverage is per crew or per hand).
- Line-ref caveat: the audit cites `src/farmbench/...` paths; the ranges above are copied verbatim from it. Spot checks confirm the cited defects still exist (`sprayPPEStocked` still accepts `usablePPEQuantity >= 1`; `set_worker_schedule` still has no hand-written schema) but line numbers have drifted (e.g. `WORKER_INJURY: 'hire_worker'` is now observe-alerts.ts:4499, cited at 3903), so re-locate before patching.

## Scenario perspective (what the persona hits in order)
- Orient with `get_safety_status` -> sees no injury, no comp claim, and is pointed at `buy_ppe` whatever the hazard (K3, K4 indirectly).
- Mitigate by rotating a hand onto a short day -> the strain preview does not move because it reads the shift setting (K6).
- Schedule the crew -> `set_worker_schedule` cannot transmit shift hours, time off or housing through the provider schema (K1).
- Buy protection -> `buy_ppe` cannot transmit a quantity; one respirator clears spray for the whole crew and the stock never wears out (K1, K5).
- Store the harvest -> the bin-entry preview, `manage_storage enter_bin` and `bin_entry` settle different risks, `enter_bin` cannot name the lot, and the denial notice is not what the description promises (K2).
- Payroll -> an unfiled filing can be charged twice across the two Night authorities (K7).
- This ordering is inferred from the findings; the audit itself does not narrate a session.
