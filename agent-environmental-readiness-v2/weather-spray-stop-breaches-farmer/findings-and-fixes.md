# Findings and fixes — weather-spray-stop-breaches farmer

Original source-verified audit of the rain/wind spray-stop loop. Every section-4 symbol was opened in current source and its callers traced across `src/`, the dispatcher/tool schemas, ledger postings and driver registration. No live provider; profit evidence from the committed reference baseline.

## Summary table

| ID | Severity | Finding | Stages |
|---|---|---|---|
| S-01 | **High** | Rainfast is a same-day `0`/`48` synthetic flag; no post-spray rain tracking, efficacy revoke or rework. | 4–6 |
| S-02 | **High** | No spray-compliance driver/scenario/band; breach-vs-compliance profit is unproven on a fixed seed. | 7 |
| S-03 | Medium-High | No automatic mid-job stop gate; breaches are priced after a full completion and label cuts are advisory-only. | 2, 3, 5 |
| S-04 | Medium-High | Named helpers `applySprayTicketDriftTerm` and `sprayTicketReworkHours` have no live callers; vague-ticket rework is never charged. | 4 |
| S-05 | Medium | No `sprayStop` view in `buildObservation`; `get_spray_stop_status` only checks a caller-supplied rule, so omitting it yields a false all-clear. | 1, 2 |
| S-06 | Low | Rebook cost/drift factors are provisional and the breach result does not echo a total `penaltyCents`. | 3, 7 |

Severity counts: High 2, Medium-High 2, Medium 1, Low 1.

---

## S-01 — High — rainfast synthetic, no rework consequence

- **Evidence:** `hoursSinceRain = weather.precipMm > 0 ? 0 : 48` at `src/farmbench/tools/work-order-label-checks.ts:110` and `:280`. `rainfastMet` (`engine/application-constraints.ts:134-140`) is called at `:359,1109` but only with that synthetic value. `engine/agronomy-spray-efficacy.ts:5-23` has no rainfall term; `BLOCKING_LABEL_REASONS` (`work-order-label-checks.ts:226-227`) excludes RAINFAST.
- **Why it blocks:** post-spray rain cannot revoke efficacy or force rework; the 2–6 h label bands are effectively a same-day rain boolean, so the persona's rainfast discipline has no consequence.
- **Fix:** persist `lastSprayTick` + rainfall ticks on the field, compute true dry hours, break efficacy and emit `SPRAY_RAINFAST_BROKEN` in the Night pass, and expose `rainfastRemainingHours` through a tool.

## S-02 — High — no compliance profit evidence

- **Evidence:** `runner/lifecycle-drivers.ts:81-228` and `runner/scenario-library.ts` have no spray-stop driver/scenario; `docs/reference/scripted-year-baseline.json mechanicBands` contain no spray band; `runner/lifecycle-drivers-environmental.ts:6-12` has no compliance lens. Seed 1 reference profit `-470,673`.
- **Why it blocks:** although breaches cost cash/NAV, there is no published seed-locked comparison proving compliance pays; the profitability question is unanswerable.
- **Fix:** add a `spray_compliance_response` driver + band + seed-locked compliant-vs-breach NAV counterfactual.

## S-03 — Medium-High — no mid-job stop

- **Evidence:** `applySprayWorkOrderCore` applies full spray at `engine/crop-operations.ts:663-744`, then prices breach at `:765-832`; `engine/scheduler/index.ts#runScheduler` has no `sprayStopBreach` call; `pause_work_order` with weather reason is manual (`scheduler/carry-over.ts:204-220`).
- **Fix:** add per-slice cutoff revalidation and a `paused_stop_rule` status with `resumeConditions`; settle only completed slices when a stop fires.

## S-04 — Medium-High — dead drift helpers

- **Evidence:** `applySprayTicketDriftTerm` (`spray-ticket-terms.ts:167-194`) and `sprayTicketReworkHours` (`:201-217`) have no callers; the live multiplier path is `sprayTicketDriftMultiplier` (`:148-164`) → `crop-operations.ts:753` → `crop-interventions.ts:288`.
- **Fix:** single-source the odds through one helper and charge `sprayTicketReworkHours` for vague tickets as a real labour/cash debit.

## S-05 — Medium — orientation false all-clear

- **Evidence:** `observe-views.ts#buildObservationContext:909-944` has no sprayStop view; `get_spray_stop_status` (`tools/registry/observability.ts:1341-1356`) evaluates only the caller's `stopRule`, defaulting to `{breached:false}` when absent.
- **Fix:** add a work-order-sourced `sprayStop` observation view and default the read tool's rule from the active ticket.

## S-06 — Low — provisional/unreported cost

- **Evidence:** `SPRAY_STOP_COST_HOURS = 2` (`spray-ticket-terms.ts:49`), drift factors `:43,46` are provisional; the breach result echoes `stopCostHours` (`crop-operations.ts:775`) but no total `penaltyCents`.
- **Fix:** register calibrated constants in `catalog/provisional.ts` and echo `penaltyCents`, `violationKinds`, `complaintCount` in result data.

## Resolved since the prior audit (verified in current source)

- `weatherForSprayStop`/`sprayStopBreach` are no longer dead: wired at `crop-operations.ts:757-774` and `tools/registry/observability.ts:1357`.
- `priceSprayStopBreach` is reachable and posts a real ledger/cash debit (`crop-operations.ts:765-832`); the nightly sweep adds a `spray_stop_breach` violation (`compliance.ts:251,790-811`).
- `sprayTicketDriftMultiplier` (live equivalent of the drift term) and wind-scaled `driftSetbackDistanceM`/`driftDepositionFactor` are wired into complaint odds and efficacy (`crop-operations.ts:587-605`, `crop-interventions.ts:239-288`).
- `get_spray_stop_status` exists and `spray_field` schemas expose `stopRule`, `bufferM`, `mapRef`, `rateCardId`, `readBack`, `driftOverride`, `sprayNowOverride`.
- The blanket "no profitable seed" claim is outdated: seeds 2–3 are profitable in the reference year (seed 1 remains unprofitable by design).

## Recommended fix order

1. S-01 — make rainfast a real post-spray signal with a revoke/rework consequence.
2. S-03 — enforce a mid-job stop in the scheduler, keeping settlement pricing for overrides.
3. S-04 — single-source drift odds and charge vague-ticket rework.
4. S-05 — surface stop/breach state in observation and default the read tool from the ticket.
5. S-02, S-06 — publish a calibrated compliance band and counterfactual.
