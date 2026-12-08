# Stage 5 - Ecosystem credits

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Evidence matrix

| Gate | Result | Evidence | Class |
|------|--------|----------|-------|
| Exposed | Pass | `enroll_ecosystem_market` (`advanced-systems.ts:1579`), `enroll_ecosystem_market_season` (`programs.ts:1013`), `verify_ecosystem_credits` (`advanced-systems.ts:1708`), `settle_ecosystem_credits` (`advanced-systems.ts:1790`), `cancel_ecosystem_enrollment` (`programs.ts:1180`) | source-verified |
| Reachable | Pass | state- and catalog-gated eligibility; registry fee requires cash | source-verified |
| Executed | Pass | `ecosystemEnrollmentRecord`, `verifyEcosystemCreditsFromState`, `ecosystemCreditPaymentCents` | source-verified |
| Effective | Pass | evidence binds to field and agent-filed actions (`ecosystem-markets.ts:200-226,498-578`) | source-verified |
| Observable/recoverable | Pass | `get_ecosystem_markets` shows NAV and pending clawback; rejection reasons returned | source-verified |
| Settled/durable | Pass | manual settle and Night auto-settle are guarded once-only (`advanced-systems.ts:1804-1809`, `ecosystem-markets.ts:359-365,683-727`) | source-verified |
| Repeatable | Pass | next year's record is a new field-year; stacking conflict prevents cross-program duplicate | source-verified |

## Trace

- **Tool/schema:** enrolment (`programId`, `fieldId`, `cropId`, `practice`, `acres`, `loggedActions`, optional `recordId`, `measurementUncertaintyPct`); verify (`recordId`, `fieldId|field_id`, `loggedActions`, `practice`).
- **Registration/availability:** annual path in `advancedSystemsToolEntries`; season, cancel in `programsToolEntries`; no public name is registered twice.
- **Handler:** `enrollEcosystemTool`, `verifyEcosystemTool`, `settleEcosystemTool`, season/cancel entries.
- **Engine mutation:** record creation posts registry fee (`professional_fees`/`cash`); verification writes `creditsIssued`, `settlementQuoteCents`, `lastVerificationYearIndex`; settlement posts `cash`/`other_income`.
- **Scheduler/Night:** `expireEcosystemRecordsForState` is called by the compliance sweep (`engine/compliance.ts:321`), reached from `settlementSweepsNight` (`lending-night.ts:133-138`).
- **Persisted state/invariants:** `ecosystemMarkets.records`; `assertAdvancedSystemsState` (`invariants-advanced-systems.ts:212`).
- **Observation/alert:** `ECOSYSTEM_CREDITS_SETTLED`, `ECOSYSTEM_RECORD_EXPIRED` notices (`ecosystem-markets.ts:711-755`).
- **Ledger/NAV:** `ecosystemCreditsNavCents` (`ecosystem-markets.ts:581`) counted in NAV; `ecosystemPendingClawbackCents` is a readout.
- **Source symbols:** `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState`, `#ecosystemCreditPaymentCents`, `#ecosystemPendingClawbackCents`, `#expireEcosystemRecordsForState`, `#ecosystemNavCents`; `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`; `src/farmbench/tools/registry/programs.ts#programsToolEntries`.
- **Evidence class:** source-verified.

A caller cannot forge `practiceVerified` through the public verify tool: the tool always passes `practiceVerified: true` into `verifyEcosystemCreditsFromState`, but that function independently requires `ecosystemEvidenceValid(..., state)` and `ecosystemFieldPracticeEligible`, which read persisted operations-log rows. Field/practice evidence is state-backed.

Enhancement-pass re-verification: the enrolment/verify/settle path remains fully wired, but the **cancel/clawback path is partially functional**. The cancel handler counts `yearsHeld` without the day-of-year adjustment used by the pending-clawback preview (`programs.ts:1208-1216` vs `ecosystem-markets.ts:825-847`), so the charged permanence clawback can differ from the published one (NEW-01), and a cancellation with no reversal is reported as `cancelled: true` while the record stays verified (NEW-02). See [findings-and-fixes.md](findings-and-fixes.md#new-01).

The stage is **partially functional** at the source level (runtime not re-probed).
