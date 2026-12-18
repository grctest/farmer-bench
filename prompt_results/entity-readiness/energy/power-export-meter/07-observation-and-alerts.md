# Stage 7 — Observation and alerts

**Verdict: Partially functional.**

The metered kWh, 50% share, 8¢/kWh quote, settlement due day and last export day are disclosed through `get_power_status`, `get_enterprise_status` and `buildObservation`. Hidden balance is not a problem — the state is published. The gap is **proactive urgency**: there is no settlement deadline or alert for a positive meter; the agent must discover the balance via status/observation or the profit-lever opportunity. This is finding **PE-NO-SETTLEMENT-DEADLINE** (Medium).

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Status |
|---|---|---|---|
| `get_power_status` discloses meter + quote | operations.ts L1000–1031: `power`, `exportQuote`, `gridExportShare`, `settlementDueDay`, `lastExportDay`, `enablingTool` | source-verified | Confirmed |
| `get_enterprise_status` discloses share/due day | diversification.ts L463–503 `energyWeather.settlementDays`, `energySiteStatus[].gridExportShare`, `settlementDueDay`, `enablingTool:'settle_energy_contracts'` | source-verified | Confirmed |
| Observation discloses meter + quote | `observe-views.ts` L1790–1801 `slices.energyExport` (`exportMeterKwh`, `tariffCentsPerKwh`, `creditCents`, `enablingTool`) | source-verified | Confirmed |
| `buildObservation` projects opportunity | `observe.ts` L4338–4349 `selectObservedOpportunities(...)` with `sell_power_export` persona-critical (L134–147) | source-verified | Confirmed |
| Meter not in NAV receivable | `scoring.ts#computeNav` uses `accountBalance(state,'receivables')`; no `exportMeterKwh` read | source-verified | Confirmed (finding PE-NAV-RECEIVABLE, stage 9) |
| No settlement deadline/alert | no `exportMeterKwh`-derived `DeadlineObservation` or alert; `observe.ts` `publishedDeadlines` has no export meter entry | source-verified | Confirmed (finding PE-NO-SETTLEMENT-DEADLINE) |
| Power alerts exist but not export settlement | `lowGeneratorReserveAlert` (power-system.ts L805–828) and `OUTAGE_FUEL_EXHAUSTED` notice (L406–422) are generator alerts only | source-verified | Confirmed |

## End-to-end trace

- **Public tool / action / schema.** `get_power_status` (`operations`, `phase '*'`, generated schema with `generatedKwh`), `get_enterprise_status` (`markets`, `phase '*'`, generated read schema), `get_profit_levers` (read-only, market domain) — all provider-visible in all phases.
- **Registration / availability predicate.** Read tools; admitted by `isAgentAdmitted`, visible every phase; no hidden prerequisites.
- **Handler.** `get_power_status.invoke` computes `powerExportQuoteCents(state)` and publishes the meter/power state; `get_enterprise_status.invoke` maps `energySites` and catalog economics; observation is built from `buildObservation` (observe.ts L4013+), which merges the `energyExport` slice only when `exportQuote.exportableKwh > 0` or a digester exists.
- **Engine mutation.** None.
- **Scheduler / Night caller.** Observation is recomputed per tool result via `observationWithSessionContext` (`dispatcher.ts` L1048–1053) and per phase/day by the runner; alerts/deadlines are derived from state, not stored for export settlement.
- **Persisted state / invariants.** Meter fields validated; quote is derived at observation time.
- **Observation / alert.** See matrix. The opportunity name is made state-aware by `visibleProfitOpportunities` (L1050–1057): with a meter it advertises `sell_power_export`, without one it keeps the lever's own tool (`settle_energy_contracts`). This is the only state-aware "prompt" surface.
- **Ledger / NAV settlement.** Observation reports the **quote** (`creditCents`), not a posted receivable; the receivable is not in NAV (stage 9).
- **Evidence class:** source-verified.

## Reality walk

- **Disclosed:** yes — metered kWh, share, price, quote, due day, last export day all appear in status and/or observation slices.
- **Hidden balance friction:** none; the balance is explicitly published.
- **Prompt/deadline:** partial. The agent sees a persona-critical opportunity and a static `enablingTool` hint, but there is no time-bound alert or deadline pushing settlement before a phase/year boundary. A credited meter can therefore sit indefinitely — exactly the "standing claim that never settles" risk this prompt targets. Fix and regression scenarios are in `findings-and-fixes.md`.
- **Nuance (accepted):** `get_power_status` / `slices.energyExport` hardcode `settle_power_export`; the state-aware next tool appears in handler refusals and the opportunity surface. Recorded in `verification.md`, not re-reported as open (F-PE-02 resolution).

Back to the [pack index](README.md).
