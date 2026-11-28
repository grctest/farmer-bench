# Stage — Lease terms and renewal (river_bottom_80 (River bottom 80))

`createLeaseAgreement`, `LEASE_NOTICE_DAY=185` (lease-engine.ts:27), `LEASE_INSTALLMENT_DAYS=[1,215]` (:30), `leaseRentDueToday`, `splitLeaseRent`, `flexLeaseRentCents`, `renewLeasesOnNoticeDay` and missed-notice rollover are live; renegotiation requests expire via `expireRentRenegotiations` (live via financial-lifecycle.ts).

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Notice/installments | lease-engine.ts:27,30 | source-verified | present |
| Renewal | #renewLeasesOnNoticeDay; leases.ts#leaseNoticeRequiredDay (15) | source-verified | present |
| Renegotiation expiry | #expireRentRenegotiations (1358) via financial-lifecycle.ts:343 | source-verified | present |
| Crop share | leases.ts#cropShareSettlementCents (34) → registry/leases.ts:1363; lending-night.ts:128 | source-verified | present |

## End-to-end trace

- **Public tool/action:** `request_rent_renegotiation`, `renegotiate_lease`, lease tools.
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578), `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** Notice-day state transitions.
- **Engine mutation:** Lease state and rent due.
- **Scheduler/Night:** lending-night.ts; `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Persisted state/invariants:** `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Observation:** Deadlines/alerts disclosed.
- **Ledger/NAV:** Rent/crop share posted once.

## Related findings

- None: all applicable gates pass source-verified.

## Resolved / now-fixed since prior audit

**Confirmed live (source-verified pass):** `expireRentRenegotiations` (lease-engine.ts:1358, live via financial-lifecycle.ts:343) transitions pending→expired; `leaseNoticeRequiredDay`/`missedNoticeRecurrenceDay` (leases.ts:15,52) are called by lease-engine.ts:1193,1240 and registry/leases.ts:187-188. These are **not** dead/advisory-only. Also confirmed with live callers: `drainageAssessmentCents`, `seedProductionContractCents`, `practicePremiumCentsPerAcre` (parcel-transfers.ts:248,274,284 → registry/observability.ts:552-560); `cropShareSettlementCents` (leases.ts:34 → registry/leases.ts:1363); `leaseEarlyTerminationCents`/`leaseImprovementCompensationCents` (lease-engine.ts:552,579 → registry/leases.ts:1578,1592).

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
