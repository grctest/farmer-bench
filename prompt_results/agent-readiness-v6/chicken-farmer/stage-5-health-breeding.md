# Stage 5 - Health and breeding

Goal: treat/call vet/report disease/standstill, vaccinate/deworm, health programmes and diagnostics, with withdrawal, quarantine and certificate gates enforced at every sale outlet.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `manage_livestock` actions plus `schedule_health_programme`, `run_herd_diagnostic`, `get_herd_health_status` (`herdHealthToolEntries`, orders 94.1-94.3) | source-verified (registry symbols), committed-artifact (orders) |
| Reachable | pass | actions need a herd; diagnostics need a scheduled task due and cash | committed-artifact |
| Executed | pass | `runHealthDiagnostic` posts a balanced veterinary/cash entry and re-derives `finance.cashCents` from the ledger (lat.md livestock-systems#Preventive herd health) | committed-artifact |
| Effective | pass | withdrawal is `max(0, start + withdrawal - currentTick)` and the sale gate blocks on the longest outstanding course (`livestock-health.ts#withdrawalTicksRemaining`, `checkLivestockSaleAllowed`) | committed-artifact |
| Observable / recoverable | pass | herd detail names the blocking treatment and days remaining; the sale gate is the authority (lat.md tools#Observations) | committed-artifact |
| Settled / durable | pass | treatment and diagnostic postings are once-per-task; vaccination records bounded to five | committed-artifact |

## Trace

- Public tools: `manage_livestock action=treat|call_vet|report_disease|standstill_status|vaccinate|deworm`, `schedule_health_programme`, `run_herd_diagnostic`, `get_herd_health_status`.
- Handler: `manageLivestock` layers + `herd-health-programme.ts#runHealthDiagnostic`.
- Engine mutation: treatment records, withdrawal clocks, quarantine/standstill stamps, vaccination coverage.
- Night caller: `advanceHerdDisease` in the livestock tick; `auditCertificationsNight` unrelated.
- Invariants: livestock health seams in `assertLivestock`.
- Observation/alert: `HERD_PREVALENCE`, `WITHDRAWAL_ACTIVE`, health-programme alerts.
- Ledger/NAV: vet fees and treatments to `veterinary`/`cash`.

## Findings

None confirmed. Layers/broilers reproduce through the hatchery, not gestation; the breeding actions are species-gated elsewhere and irrelevant here.
