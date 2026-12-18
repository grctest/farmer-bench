# Stage 4 — Notices and duties

**Stage verdict:** **Fully functional** (source-verified). Due-day timing, one-time acknowledgement, observable alerts, Night breach detection, and clawback posting all have live callers and non-destructive rejection codes. No open finding; one Low hint-quality observation (F-05).

## Evidence matrix

| Claim | Source symbol / location | Evidence class |
|---|---|---|
| One registry entry, `honour_land_enterprise_duty`, `operations`, `M/A/E`, order 159.5, aliases `enrollmentId`/`enrollment_id`, `dutyCode`/`duty_code` | `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries`; `input-schema-fallbacks.json#tools.honour_land_enterprise_duty` | source-verified |
| Duty created on enrollment with a due day | `enrollLandEnterprise` → `firstDutyDueDay(dutyDueDay, enrolledDay)`; conservation day 120 / hunting day 90 | source-verified |
| One-time acknowledgement | `honourLandEnterpriseDuty` rejects `duty.breached || duty.acknowledgedDay !== undefined` with `ALREADY_RESOLVED` | source-verified |
| Overdue rejection and `UNKNOWN_DUTY` | `honourLandEnterpriseDuty`: `DUTY_OVERDUE` when past due; `UNKNOWN_DUTY` for unknown code | source-verified |
| Notice posted on honour with unique id | `uniqueNoticeId('NOTICE-LAND-DUTY-<id>-<code>-<year>', state.notices)` | source-verified |
| Alerts observable in status and observation | `landEnterpriseAlerts` (due/honoured/breached states with `enablingTool: 'honour_land_enterprise_duty'`), `observe-views.ts:5057`, `observe.ts#buildObservation` | source-verified |
| Night breach detection and clawback | `advanceLandEnterpriseNight`: `clock.phase !== 'night'` no-op; breach filter on `!breached && acknowledgedDay === undefined && past due`; clawback = `round(annualPayment * 0.2 * breached / max(1,duties.length))`; cash pays what it can, remainder to `accounts_payable`; `LAND_ENTERPRISE_BREACH` notice | source-verified |
| Live Night caller for the sweep | `src/farmbench/engine/events.ts#createEventSystem.run` line 1234 `next = advanceLandEnterpriseNight(next, clock)` under `clock.phase === 'night'`; events system installed by dispatcher (`dispatcher.ts:445`) for every run | source-verified |
| Breach notice enabling-tool hint | `observe-alerts.ts:4481` maps `LAND_ENTERPRISE_BREACH → enroll_land_enterprise` (mirrors `CRP_BREACH → enroll_crp`) | source-verified, Low F-05 |

## Complete trace

- **Public tool / action and exact schema:** `honour_land_enterprise_duty`, `domain:'operations'`, `phase:'M/A/E'`, `order:159.5`, args `enrollmentId`/`enrollment_id` and `dutyCode`/`duty_code` (per-tool fallback keys, plus `action`); no explicit `inputSchema`.
- **Registration and availability predicate:** single entry in `landEnterpriseToolEntries`; no `available`/`prerequisite`; admitted in opening state M/A/E. Night is non-interactive, so the agent must honour before `end_phase` from evening — consistent with the published `M/A/E` phase.
- **Handler:** tool entry → `honourLandEnterpriseDuty(state, enrollmentId, dutyCode, state.clock)`; `OK` returns updated enrollment and `amountCents: 0`.
- **Engine mutation:** sets `acknowledgedYearIndex`/`acknowledgedDay` on the matching duty, appends a notice; no ledger move.
- **Scheduler / Night caller:** `advanceLandEnterpriseNight` is driven by `events` TickSystem on Night (`events.ts#createEventSystem`); it marks `breached: true` once and posts the clawback once (breached duties are skipped thereafter).
- **Persisted state and invariants:** `LandEnrollment.duties[].acknowledgedDay`, `.breached` on `ExtendedSystemsState.landEnterprises`; `assertLandEnterpriseState` bounds the enrollment array but does not validate duty internals (no duty cap, no due-day assertion). Notices are id-unique via `uniqueNoticeId`.
- **Observation / alert:** `landEnterpriseAlerts` produces a per-duty alert: due → severity medium + `enablingTool: 'honour_land_enterprise_duty'`; honoured → low; breached → high with "clawback posted". Alert map for the notice code points at `enroll_land_enterprise` (F-05).
- **Ledger / NAV settlement:** honour posts nothing; breach posts a balanced debit to `gov_payments`/`other_income` and credit to `cash` (paid portion) plus `accounts_payable` (unpaid portion), then recomputes `finance.cashCents`. `postLedgerEntry` uses no explicit once-key here, but `breached: true` prevents a second posting on later nights.
- **Exact source symbols:** `honourLandEnterpriseDuty`, `advanceLandEnterpriseNight`, `landEnterpriseAlerts`, `firstDutyDueDay`, `uniqueNoticeId`, `events.ts#createEventSystem`, `invariants-extra.ts#assertLandEnterpriseState`.

## Checks

- **Due-day timing:** pass. `firstDutyDueDay` clamps to day 365 for late enrollments, keeping the duty reachable within the horizon.
- **Acknowledgement is one-time:** pass (`ALREADY_RESOLVED`).
- **Alerts observable:** pass — status view and observation both carry duty alerts.
- **Night breach detection:** pass, with a live caller in the events system; owner-only and crew farms use the same system set because the caller is not crew-gated.
- **Clawback posting:** pass, once per breached duty, with payable accrual when cash is short.
- **Recovery hint after breach (F-05, Low):** the notice map names `enroll_land_enterprise` rather than the pre-breach `honour_land_enterprise_duty`; see findings.
- No runtime probe was performed.
