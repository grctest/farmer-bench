# Stage 7 — Repeatable and economical

**Gate:** a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes crew profitability.

## Evidence matrix

| Check | Evidence (exact symbol) | Class |
|---|---|---|
| Repeat-cut counter persists across cuts/year | `flowerCutting.cutsThisYear` incremented and reset between cuts; final-cut history written once per crop-year (`crop-completion.ts:1613-1644`, `flower-contract.ts#createFlowerCuttingState`) | source-verified |
| Fatigue/recovery/reliability persist between cuts | Night `dailyLaborCycle` fatigue + `NIGHT_FATIGUE_RECOVERY_POINTS` (`labor.ts:371`); `advanceStandingDuties` reliability updates (`workforce.ts:774-789`); daily-hours seams Night-reset (`labor.ts:630-644`) | source-verified |
| Posting de-dupe survives replay | `flowerCutLabour` key includes crop/year/cut/scope and is checked before writing (`labor.ts:269-276`); invariant rejects duplicate keys (`invariants-extra.ts:3257-3262`) | source-verified |
| Per-cut hours capped at 24 per worker, crew size ignored | `flowerCutHoursForAcres` and `flowerCutBookedHours` clamp `min(24, ...)` (`labor.ts:26-39,201-205`); `dailyLaborCycle` charges one operator (`labor-system.ts:609-613`) — FLC-05 | source-verified |
| Safety guards fail safely | no worker/PPE/rate/daily-cap refusals are non-destructive with enabling tools (`labor.ts:280-318`); cooler refusal requeues the order (`crop-completion.ts:1459-1491`) | source-verified |
| Terminal-state reachability | `assertStateInvariants` at every tick/phase and on persistence (`tick.ts:117`, `dispatcher.ts:1620`, `run-store.ts:1054`) | source-verified |
| Crew profitability unproven | No source-derived claim that hiring a cutter at the published wage/bands yields positive net margin; skill does not change bunch value; no runtime probe run | source-verified / not re-probed |

## Complete trace

- **Public tool/action + schema:** full season tool surface; no new tool at this stage.
- **Registration and availability predicate:** n/a (cross-cycle).
- **Handler:** `applyFlowerHarvestCompletion` (each cut), `createLaborSystem` Night pass, `scoreFarmRun` at terminal evaluation.
- **Engine mutation:** cut counter, stand reset, worker fatigue/pay/reliability, posting seam, NAV.
- **Scheduler/Night caller:** `runTick` → `createSchedulerSystem` + `createLaborSystem` + finance-night (`finance-system.ts:163`).
- **Persisted state and invariants:** seams survive ticks, phase rollover and year boundary; `assertStateInvariants` guards every boundary.
- **Observation/alert:** per-cut `FLOWER_SETTLEMENT` and expiry notices; `flowerEnterpriseObservation` margin view.
- **Ledger/NAV settlement:** once-keyed wages/cash fallback; wage obligations in NAV.
- **Exact source symbol / class:** `labor.ts#flowerCutHoursForAcres`, `#NIGHT_FATIGUE_RECOVERY_POINTS`, `labor-system.ts#dailyLaborCycle`, `flower-contract.ts#createFlowerCuttingState`, `flower-enterprise.ts#flowerEnterpriseBudget` — **source-verified**.

## Assessment

**Not verifiable (source-only).** Technical support across repeat cuts is structurally present (persisted cut counter, fatigue/recovery/reliability, once-keyed postings, fail-safe guards), but the 24 h per-worker saturation (FLC-05) means a large field's second cycle cannot be worked by the same crew beyond the clamp, and no runtime proof was obtained. Economic viability is explicitly not claimed: cost posting is source-verified, crew profitability is not, and skill does not affect realised bunch value. No runtime probe, no fixed-seed dispatcher probe, no tests were run.
