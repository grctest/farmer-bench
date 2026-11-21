# Findings and fixes — worker-safety and PPE farmer (v3)

Severity-ranked findings derived from current source and seed-1 probes. Status values: **NEW** = first surfaced by this v3 audit; **still-open** = a live limitation of the current tree. There is no v1/v2 folder for this scenario, so there are no prior finding IDs to migrate; the related `large-crew-multi-foreman-farmer` v2 audit was skimmed for context only and is not treated as a prior version of this audit.

## Critical

### WSP-1 — `bin_entry` accepts an unknown `lotId` and crashes the next tick (NEW)

- **Evidence (probe, seed 1):** `bin_entry({oxygenPct:20.9, crustedGrain:false, harnessUsed:true, standbyObserver:true, lotId:'BOGUS-LOT'})` returned `OK` and stored `{"lotId":"BOGUS-LOT", ...}` in `extendedSystems.binEntries`. The following `end_phase` threw `TypeError: bin entry references unknown lot BOGUS-LOT`.
- **Cause:** the handler resolves the lot only for the dust/fire readout (`src/farmbench/tools/registry/operations.ts:479-485`) and never requires it to exist before `recordBinEntry` writes the record (`:507-516`). `recordBinEntry` stores any `lotId` (`src/farmbench/engine/bin-entry.ts:59-75`), and `assertBinEntryState` rejects lots not in inventory (`:132-137`), which `assertStateInvariants` calls on every tick.
- **Impact:** one mistyped or malicious `lotId` produces invalid state and permanently blocks phase advancement for the run; the safety strategy's own primary tool can end the season.
- **Fix:**
  1. In `src/farmbench/tools/registry/operations.ts:479-485`, reject before writing: `if (lotId.length === 0 || lot === undefined) return { state, code: 'UNKNOWN_LOT', data: { lotId } };` (place before both the denied and allowed `recordBinEntry` calls).
  2. Defensive second layer: in `recordBinEntry` (`src/farmbench/engine/bin-entry.ts:49-58`), return `state` unchanged (or throw a typed `FarmBenchValidationError`) when `lotId` is not in `state.inventory`.
  3. Add a regression test with an unknown `lotId` asserting `UNKNOWN_LOT` and that a subsequent `end_phase` succeeds.

## High

None found. The core safety mechanics (certification, PPE, heat/strain, bin gates, filings, comp) are wired to real state mutations and settlement.

## Medium

### WSP-2 — Safety-inspection mechanic is unwired dead code (still-open)

- **Evidence:** `SAFETY_INSPECTION_INTERVAL_DAYS = 90`, `safetyInspectionDue`, `scheduleSafetyInspection` and `completeSafetyInspection` exist (`src/farmbench/engine/safety.ts:180-296`), but grep across `src/` finds no tool or Night caller for the schedule/complete functions. The only consumer of the completion marker is the force-majeure handler's `inspectorSignoff` (`src/farmbench/tools/registry/advanced-systems.ts:1163-1173`), which therefore can never be satisfied through the public tool surface.
- **Impact:** a documented 90-day safety cadence and an inspector-signoff path are inert; an agent cannot schedule or complete an inspection.
- **Fix:** either (a) add a `manage_safety` tool dispatching `schedule`/`complete` over `scheduleSafetyInspection`/`completeSafetyInspection`, and wire `safetyInspectionDue` into a Night/scheduler pass that books the due item, or (b) remove the dead helpers and the force-majeure signoff branch and document that safety inspection is not modeled. Update `lat.md/environmental-systems.md#Worker safety` to match whichever is chosen.

### WSP-3 — Heat/strain, PPE and filing deadlines are not proactively observable (still-open)

- **Evidence:** `get_safety_status` returns only incident count, required certs, worker certs and notices (`src/farmbench/tools/registry/observe.ts:1155-1178`); `buildObservation` has no safety/heat/strain/PPE alert (`src/farmbench/engine/observe.ts:858-910`); `namedDeadlines` omits `LABOUR_FILING_REQUIREMENTS` (`:1608-1764`); PPE/filing status lives in a separate tool (`src/farmbench/tools/registry/compliance.ts:767-783`); no `get_owner_exposure` tool is registered (probe).
- **Impact:** a text-only safety agent must know to call two or three status tools and compute urgency itself; the daily brief gives no enabling hint before an injury or fine lands. `lat.md/tool-domains.md#Schema fallbacks` / `lat.md/tools#Observations` promise enabling information.
- **Fix:** extend `get_safety_status` with `ppeHazardFactor`, heat/strain exposure summaries and `filingDaysUntil`; push labour filings into `namedDeadlines` with `enablingTool: 'file_labour_compliance'`; add a safety alert to `buildObservation`; register `get_owner_exposure`; publish `HEAT_STRESS_TEMP_C`/`ERGONOMIC_HOURS_THRESHOLD` in tool descriptions.

### WSP-4 — Certified-rate discount is narrow; strain and owner heat paths are unprotected (still-open)

- **Evidence:** worker `rollInjury` counts only `equipment_training`/`wps_handler` as certified (`src/farmbench/engine/labor-system.ts:105-107`), ignoring `sprayer_applicator`/`cdl` even though `SAFETY_CERTIFICATIONS` lists them (`src/farmbench/engine/safety.ts:55-60`); the ergonomic-strain draw uses neither PPE nor certification (`src/farmbench/engine/labor-system.ts:109-123`); the owner Night roll applies PPE but not `heatInjuryFactor` (`:299-313`), unlike the worker roll (`:677-693`).
- **Impact:** certifying the obvious dangerous-work operators and stocking PPE do not fully reduce the modeled hazards, weakening the core "protection pays" premise.
- **Fix:** derive the worker discount from the full `SAFETY_CERTIFICATIONS` set; multiply the ergonomic draw threshold by `ppeFactor` and the certified multiplier; apply `heatInjuryFactor(dailyWeather(seed, clock.day).tMaxC)` to the owner probability.

## Low

### WSP-5 — Two bin-entry paths with divergent effects (NEW)

- **Evidence:** `bin_entry` (`src/farmbench/tools/registry/operations.ts:453-539`) records incidents/entries, dust loss and owner exposure; `manage_storage action=enter_bin` (`src/farmbench/tools/registry/storage.ts:383-419`) only enforces the gate and returns `OK`/`ENTRY_DENIED` with no side effects.
- **Fix:** route `enter_bin` through the same enforcement choke, or mark it preflight-only with `redirect: ['bin_entry']` on `OK` and say so in its description.

### WSP-6 — `get_safety_status.hazards` is a count, not a rate (still-open)

- **Evidence:** `hazards: state.safety?.incidents ?? 0` (`src/farmbench/tools/registry/observe.ts:1159`).
- **Fix:** rename to `incidentCount` (keep `hazards` alias for one release).

## Info

### WSP-7 — Safety has no profit signal and no profitability floor (still-open)

- **Evidence:** no safety entries in `src/farmbench/engine/profit-opportunities.ts`; seed-1 no-op year NAV 26,586,000 -> 21,178,013c; documented residual in `lat.md/agent-readiness.md#V2 re-analysis (current implemented state)` and `README.md:3-7`.
- **Fix:** add safety levers to the opportunity catalog; supply external fixed-cost/yield calibration and a profitability floor before treating the benchmark as proven playable; publish per-season safety accounting on the result card. Do not invent constants locally.

## Verified-working baseline (not findings)

- `get_safety_status`, `get_labour_compliance_status`, `get_owner_status` reads (`src/farmbench/tools/registry/observe.ts:1149-1198`, `src/farmbench/tools/registry/compliance.ts:767-783`).
- `buy_ppe` -> `ppeHazardFactor 0.5` and real ledger cost (`src/farmbench/engine/labour-compliance.ts:95-123,267-332`; probe).
- `manage_workforce action=certify` -> real cert + skill + fee (`src/farmbench/engine/workforce.ts:402-499`; probe).
- Work-order spray certification gate (`src/farmbench/tools/registry-work-order-activation.ts:215-250`).
- Bin confined-space gates, denial incident, 10% dust/fire smoke-damage loss (`src/farmbench/engine/drying.ts:431-445`, `src/farmbench/engine/bin-entry.ts:35-123`; probe + direct engine check).
- Filing lateness pricing and Night follow-up, workers-comp premium/claim posting (`src/farmbench/engine/labour-compliance.ts:126-264`, `src/farmbench/engine/labour-management.ts:742-791`, `src/farmbench/engine/labor-system.ts:554,597,788-837`).
- Owner injury cause/recovery/blocked-capabilities and dispatcher capability block with alternatives (`src/farmbench/engine/wellbeing-system.ts:433-474`, `src/farmbench/runner/dispatcher.ts:1024-1050`).
- Full 365-day / 1460-tick settlement and NAV breakdown reconciliation (`src/farmbench/engine/facade.ts#endPhase`, `src/farmbench/engine/scoring.ts#scoreFarmRun`; probe).
