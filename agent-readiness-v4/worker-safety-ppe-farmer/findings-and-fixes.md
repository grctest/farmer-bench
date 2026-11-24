# Findings and fixes — worker-safety and PPE farmer (v4)

Severity-ranked re-analysis with exact file/symbol evidence. Every v3 finding (WSP-1..WSP-7) was re-opened against current source; no v3 line number was trusted. One seed-1 probe (`/tmp/opencode/probe-v4-wsp.ts`) confirmed the bin-entry fix and status envelopes; injury-rate arithmetic and full-year NAV are **source/artifact-verified, runtime not re-probed**. No probe result is invented.

Severity: **Critical** crashes a run; **Medium** degraded/dead/misleading safety seam; **Low/Info** robustness or evidence caveat. Status: **FIXED** verified closed; **PARTIAL** evidence improved but headline goal unmet; **mostly FIXED** headline closed, sub-item open; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).

---

## WSP-1 — Critical — FIXED — unknown `lotId` no longer crashes the next tick

**v3:** `bin_entry` accepted a bogus `lotId`, wrote an invalid `binEntries` record, and the next phase advance threw `TypeError: bin entry references unknown lot …`.

**Current evidence.** Two layers: `src/farmbench/tools/registry/operations.ts:484-485` returns `{state, code:'UNKNOWN_LOT', data:{lotId}}` when a non-empty `lotId` resolves to no inventory lot, before either the denied or allowed `recordBinEntry` call; and `src/farmbench/engine/bin-entry.ts#recordBinEntry:183-188` returns `state` unchanged when the lot is unknown or the risk index is non-finite. `assertBinEntryState` (`:264-275`) still validates every tick, but no invalid record can now be written. Probe: `bin_entry {lotId:'BOGUS-LOT',...}` returned `UNKNOWN_LOT` and the subsequent `advance_one_day` returned `OK` (v3 threw). **Fix:** none; keep a regression that an unknown lot is rejected and the next phase advances.

## WSP-2 — Medium — mostly FIXED — inspection deadline visible, completion still unwired

**Fixed:** `namedDeadlines` now pushes a `safety_inspection` deadline at `SAFETY_INSPECTION_INTERVAL_DAYS` with `enablingTool:'get_safety_status'` unless `safety_inspection_done:<year>` is recorded (`src/farmbench/engine/observe-alerts.ts:42,490-505`). Force-majeure inspector signoff is now derived from `SAFETY_INSPECTION_DONE` notices / `safety_inspection_done:` markers rather than caller booleans (`src/farmbench/tools/registry/advanced-systems.ts:1208-1223`). **Open:** `scheduleSafetyInspection`/`completeSafetyInspection` (`src/farmbench/engine/safety.ts:225,260`) still have **no tool or Night caller** (grep across `src/farmbench/tools/` finds none), so the deadline is visible but cannot be satisfied through the public surface.

**Exact fix.** Add a `manage_safety` tool dispatching `schedule`/`complete`, and wire `safetyInspectionDue` into a Night/scheduler pass that books the due item — or delete the dead helpers and the signoff branch and document that inspection is not modeled.

## WSP-3 — Medium — mostly FIXED — deadlines surfaced, safety status still thin

**Fixed:** `namedDeadlines` publishes `LABOUR_FILING_REQUIREMENTS` deadlines with `enablingTool:'file_labour_compliance'` (`src/farmbench/engine/observe-alerts.ts:18,462-479`), plus the safety-inspection deadline (`:490-505`); `get_labour_compliance_status` exposes `requirements`, `filings`, `ppe` and `ppeHazardFactor` (`src/farmbench/tools/registry/compliance.ts:858-871`; probe `ppeHazardFactor:1`). **Open:** `get_safety_status` still returns only `hazards`, `requiredCertifications`, `workers`, `recentNotices` (`src/farmbench/tools/registry/observe.ts:1152-1185`; probe-confirmed keys) — no PPE, heat/strain summary or `filingDaysUntil`; no `get_owner_exposure` tool is registered; `buildObservation` has no safety/heat/strain block.

**Exact fix.** Extend `get_safety_status` with `ppeHazardFactor`, heat/strain summaries and filing days-until; add a safety alert to `buildObservation`; register `get_owner_exposure`; publish `HEAT_STRESS_TEMP_C`/`ERGONOMIC_HOURS_THRESHOLD` in tool descriptions.

## WSP-4 — Medium — still-open — narrow certification and unprotected strain/owner paths

**Current evidence.** Worker `rollInjury` still counts only `['equipment_training','wps_handler']` as certified (`src/farmbench/engine/labor-system.ts:113`), ignoring `sprayer_applicator`/`cdl` from `SAFETY_CERTIFICATIONS` (`src/farmbench/engine/safety.ts:55-60`). The ergonomic draw uses `ergonomicInjuryRate(hoursWorked, worker.fatigue)` with no `ppeFactor` or cert multiplier (`labor-system.ts:116-124`), even though `rollInjury` receives both (`:108-112`). The owner Night roll multiplies base probability by `exposure.multiplier * ppeHazardFactor(state)` but no heat factor (`labor-system.ts:300-321`); the `heatInjuryFactor` call at `:710-714` belongs to the worker roll, not the owner roll.

**Exact fix.** Derive the worker discount from the full `SAFETY_CERTIFICATIONS` set; multiply the ergonomic rate by `ppeFactor` and a certified multiplier; apply `heatInjuryFactor(dailyWeather(seed, clock.day).tMaxC)` to the owner probability. Source-verified, runtime rate probe not re-probed.

## WSP-5 — Low — FIXED — one bin-entry enforcement choke

**Current evidence.** `src/farmbench/tools/registry/storage.ts:383-389` now calls `performBinEntry` from `src/farmbench/engine/bin-entry.ts#performBinEntry:62-` — the same shared choke used by `bin_entry` (`src/farmbench/tools/registry/operations.ts:475-520`), which records entries/incidents, dust-fire loss and owner exposure via `recordBinEntry`. The divergent gate/notice-only path is gone. **Fix:** none; keep a regression that both tools record a `binEntries` record and apply identical gates.

## WSP-6 — Low — still-open — `hazards` is an incident count

**Current evidence.** `src/farmbench/tools/registry/observe.ts:1162` still sets `hazards: state.safety?.incidents ?? 0`; probe `get_safety_status` reported `hazards:0` on a fresh run. The name invites comparison with engine hazard rates (`ppeHazardFactor`, heat/strain rates), which are different quantities. **Exact fix.** Rename to `incidentCount` (keep `hazards` as an alias for one release) and document the units.

## WSP-7 — Info — PARTIAL — published flags verified, seed 1 unprofitable; safety still not a listed opportunity

**Partial:** `docs/reference/scripted-year-baseline.json:19-44` seeds 1/2/3 `profitCents` = −478,835 / +945,707 / +1,469,650 with flags false/true/true; `scripts/check-reference-year.ts:13` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the flag threshold and `:40-54` fails closed both ways when a published flag disagrees with recomputed profit. Seed 1 remains unprofitable (2/3 profitable) and no persona-specific band exists. **Open:** `src/farmbench/engine/profit-opportunities.ts` still has no safety/PPE/injury lever, so safety spend earns no opportunity signal or per-season ROI card. Full-year safety counterfactual not re-probed. **Exact fix.** Add bounded safety levers to the opportunity catalog and publish per-season safety accounting; do not invent constants locally.

## Verified-working baseline (not findings)

`get_labour_compliance_status` PPE/hazard factor; `buy_ppe` real cost and hazard reduction (`src/farmbench/engine/labour-compliance.ts:267-332`); `manage_workforce action=certify` real cert+fee (`src/farmbench/engine/workforce.ts:402-499`); work-order spray certification gate; bin confined-space gates and 10% smoke loss (`bin-entry.ts:35-123,200-240`); filing lateness and comp premium/claim posting (`labour-compliance.ts:126-264`, `labour-management.ts:743-791`); owner injury recovery/blocked capabilities (`wellbeing-system.ts:433-474`).

## v3 findings now closed by applied fixes

- **WSP-1 (NEW CRITICAL)** — `UNKNOWN_LOT` guard (`operations.ts:484-485`) + `recordBinEntry` defensive return (`bin-entry.ts:183-188`); probe advanced cleanly.
- **WSP-5** — `manage_storage enter_bin` routed through `performBinEntry` (`storage.ts:383-389`).
- **WSP-2 (headline)** — safety-inspection deadline with enabling tool (`observe-alerts.ts:490-505`) and state-derived signoff (`advanced-systems.ts:1208-1223`).
- **WSP-3 (headline)** — labour-filing deadlines (`observe-alerts.ts:462-479`) and PPE/hazard read (`compliance.ts:858-871`).


Not closed: WSP-2 (schedule/complete), WSP-3 (safety status/observation), WSP-4, WSP-6, WSP-7 (opportunity); WSP-7 profitability sub-item is PARTIAL — flags verified bidirectionally but seed 1 remains unprofitable.

## Follow-up re-scan against post-v4 landed changes

Re-scanned the still-open findings against the later landed change set against current source. **No additional still-open finding was demonstrably closed:** no tool in `src/farmbench/tools/` schedules/completes safety inspections; `get_safety_status` still returns only count/certs/notices (`observe.ts:1152-1185`); `rollInjury` still counts only two certs and the owner roll still omits heat (`labor-system.ts:113,300-321`); `hazards` is still an incident count; no safety lever in `profit-opportunities.ts`. The landed labor changes (failed-review pay withholding, `OPERATOR_EXHAUSTED` delegation, wage/owner-hours schema keys) touch separate seams. New caveat: WSP-7 is PARTIAL — published flags verified bidirectionally, but seed 1 is unprofitable and no safety-specific band exists.

## Recommended fix order

1. WSP-4 (full cert set, strain PPE, owner heat) — restores the "protection pays" premise.
2. WSP-3 residual (safety status/owner exposure) and WSP-2 residual (inspection tool) — makes deadlines actionable.
3. WSP-6 rename and WSP-7 opportunity catalog; preserve WSP-1/5 with regressions.
