# Stage 3 — Service fees

Only the vet fee is discounted by standing. Nutritionist/agronomist multipliers are published in a read-only status view but are not applied to their booking fee, and contractor rates ignore reputation. Evidence: **source-verified**. Finding: REP-01.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `manage_consultation status` publishes `vetStanding`, `nutritionistStanding`, `cropConsultantStanding` |
| Reachable | Pass | all specialists bookable through `manage_consultation request` |
| Executed | Partial | `requestConsultation:391-400` applies multiplier only for `specialistId === 'vet'` |
| Effective | Partial | nutritionist/agronomist fee = `SPECIALISTS[id].costCents × 1` regardless of standing |
| Observable | Fail-as-advertised | status view shows price/terms multipliers for all three, but only vet's is real |
| Settled/durable | Pass | actual fee posted to ledger once per booking |
| Repeatable | Pass | per-specialist caps prevent free repeats |

## Complete trace

- **Public tool / schema:** `manage_consultation` with `action: status|request`; status returns specialist fees plus `vetStanding`, `nutritionistStanding`, `cropConsultantStanding` (registry/consultation.ts:203-212).
- **Registration / predicate:** `consultationToolEntries` in `TOOL_REGISTRY`; cash and per-specialist caps gate booking.
- **Handler:** `registry/consultation.ts:184-235` (status) and `request` branch → `requestConsultation` (consultation.ts:389-403).
- **Engine mutation:** `feeMultiplier = specialistId === 'vet' ? reputationServiceFeeMultiplier(getReputationScore(state, COUNTERPARTY.vet)) : 1`; `feeCents = max(1, round(costCents × feeMultiplier))`. `reputationServiceFeeMultiplier` defined at reputation.ts:124.
- **Scheduler / Night:** `advanceConsultationNight` resolves replies; no fee change.
- **Persisted state / invariants:** `ConsultationRecord.costCents`, ledger; invariants-extra.ts.
- **Observation / alert:** the three standing readouts are advisory-only; contractor capacity (not rate) is reputation-adjusted at `contractor-capacity.ts#reputationAdjustedContractorCapacityPct:483`.
- **Ledger / NAV:** fee debited once; no NAV credit.
- **Source symbols:** `consultation.ts#requestConsultation:389-403`, `#vetConsultStanding:1393`, `#nutritionistConsultStanding:1402`, `#cropConsultantStanding:1416`; `registry/consultation.ts:210-212`; `commercial-helpers.ts#contractorRate:16`.
- **Evidence class:** source-verified.

## Finding

- **REP-01 (Medium):** apply `reputationServiceFeeMultiplier` to nutritionist/agronomist (and contractor rate) or stop publishing multipliers that are not applied. Fix and regressions in [findings-and-fixes.md](findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30: REP-01 open — nutritionist/agronomist standing multipliers never reduce cash. Current symbols: `requestConsultation`, `reputationServiceFeeMultiplier`, `counterpartyReputationMultipliers`, `buyerStandingBlock`, `regulatorStandingView`. Historical stage analysis above is retained.
