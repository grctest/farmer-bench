# Findings and fixes — large-crew multi-foreman farmer

Proposed regressions only; none executed.

## CRE-V6-01 — High — Caller `seasonPhase` controls hire surge, pool and candidate quality
Evidence: `tools/registry/labor.ts:359-362,375-396,574-585`; `engine/labour-management.ts:614-616,619-653,717-770`.
Fix: in `hire_worker` handler derive `seasonPhase` solely from `onboardingPhaseForDay(state.clock.day)`; move caller value to `ignoredArgs` (extend list at `labor.ts:646-659`) and use clock phase for `hireMarketPoolSize`, `hireMarketCandidate`, `hiringCostCents`, `hireSurgeMultiplier`. Apply same in `get_hire_market` handler.
Positive: peak-day hire with `seasonPhase:'offpeak'` (invented) still pays peak surge + peak pool. Negative: off-peak hire unchanged; echo shows `seasonPhase` in `ignoredArgs`.

## CRE-V6-02 — Medium — Caller-declared reliability/no-show when hiring without market index
Evidence: `labor.ts:517-552` (reliability 0.6–0.98 caller, noShowProb 0–0.4 caller; only skill is market-ceiling-capped `:401-423`).
Fix: when `marketIndex===undefined`, ignore caller `reliabilityScore`/`noShowProb` (bounds/default 0.85 retained), echo in `ignoredArgs`; when index given, both must come from candidate (already `:518-521`).
Positive: explicit hire with `reliabilityScore:0.98,noShowProb:0` records seam reliability 0.85 and pricing at 0.85. Negative: market-index hire still records candidate reliability verbatim.

## CRE-V6-03 — Medium — CRE-04 still open: unfiled-filing charges not in compliance status
Evidence: charges persist in `labourCompliance.obligations` (`engine/labour-compliance.ts:423-428`) + markers (`finance/payroll-night.ts:35`); `get_labour_compliance_status` (`tools/registry/compliance.ts:901-930`) omits both.
Fix: add `obligations: state.extendedSystems?.labourCompliance?.obligations ?? []` and `unfiledMarkers` (filter `programsState.applications` prefix `labour_filing_unfiled:`) to status data; update description.
Positive: past-due unfiled year → status lists obligation with chargedCents matching ledger fines. Negative: filed year → obligations empty for that filing, no marker.

## CRE-V6-04 — High (economic) — CRE-01 still open: crew economics unproven
Evidence: no fixed-seed large-crew margin in committed artifacts; reference scripted seeds 1–3 unprofitable (mixed driver, not crew persona).
Fix: publish crew-persona baseline via sanctioned regeneration (driver variant hiring ≥6 hands, ≥2 foremen, delegating field orders) with seed 1–3 NAV/profit flags recomputed, or explicitly label crew economics unverified in README/reference notes.
Positive: baseline completes 365d, flags match recomputation, wages+penalties reconcile to ledger. Negative: a baseline claiming profit while recomputed profit ≤0 fails the check gate.

## CRE-V6-05 — Medium — One-off chore hours not reserved by default (standing duties are)
Evidence: `engine/scheduler/capacity.ts:751-755` opt-in; lat `machinery-labor#Worker skill…` advisory seam note. Delegated `assign_task` chores can coexist with a fully scheduled field day.
Fix: `resolveOverheadReserveHours` include `choreReserveHours(state)` unconditionally (see SOLO-V6-05 — shared fix).
Positive: 8h chore booking reduces `availableCrewHours` readout + scheduler slots. Negative: zero chores → unchanged capacity.

## CRE-V6-06 — Low — Reviewer/manager identity is caller-asserted in lifecycle tools
Evidence: `tools/registry/delegation.ts:82-93` (`reviewerId` defaults to task manager), `:259-260` (`managerId`); engine checks seam policy (`engine/delegation.ts:322-339`) so not exploitable beyond naming a real authorised foreman.
Fix: document attestation in tool descriptions, or derive reviewer from task `managerId` only (drop explicit `reviewerId` override) in `verify_task` handler.
Positive: foreman review without prior `set_autonomy_policy` still `FOREMAN_NOT_AUTHORISED`. Negative: naming a non-manager hired hand still rejected `MANAGER_NOT_FOREMAN`/`NOT_TASK_MANAGER`.

## CRE-V6-07 — Low — `MANAGER_EXHAUSTED` hint omits resting argument
Evidence: hint `set_worker_schedule` (`registry/delegation.ts:58-60,109-110`); rest requires `timeOffDays>0` (`labor.ts:976,1014`), direct path is `rest_worker` (`labor.ts:792`).
Fix: change enablingTool to `rest_worker` with `workerId` in data for `MANAGER_EXHAUSTED` in `assign_report`/`verify_task` handlers.
Positive: fatigued foreman → hint tool, when called, books timeOff and next-day `assign_report` succeeds. Negative: rested foreman hint unchanged (no hint on success path).
