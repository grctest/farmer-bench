# Stage 2 - Evidence authority

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Evidence matrix

| Gate | Result | Evidence | Class |
|------|--------|----------|-------|
| Exposed | Pass | `verify_ecosystem_credits` (`advanced-systems.ts:1708`) | source-verified |
| Reachable | Pass | requires an enrolled record id (`1728-1733`) | source-verified |
| Executed | Pass | `verifyEcosystemCreditsFromState` (`ecosystem-markets.ts:498`) | source-verified |
| Effective | Pass | `ecosystemEvidenceValid(..., state)` rejects forged flags and unbacked actions (`200-226`) | source-verified |
| Observable/recoverable | Pass | rejection reasons `invalid_evidence`, practice-evidence reasons, `PROGRAM_CONFLICT` | source-verified |
| Settled/durable | Pass | verification stamps year/day on the record (`ecosystem-markets.ts:402-403`) | source-verified |
| Repeatable | Pass | once per year guarded (`466-468`) | source-verified |

## Trace

- **Tool/schema:** `verify_ecosystem_credits` (`recordId`, `fieldId|field_id`, `loggedActions`, `practice`).
- **Registration/availability:** `advancedSystemsToolEntries` only; no shadow registration.
- **Handler:** `verifyEcosystemTool`.
- **Engine mutation:** record updated to `verified` or `rejected`; `settlementQuoteCents` written from the program price.
- **Scheduler/Night:** settlement/expiry in the compliance sweep (`compliance.ts:321`).
- **Persisted state/invariants:** `ecosystemMarkets.records`; `assertAdvancedSystemsState`.
- **Observation/alert:** `reasons` array returned to the agent.
- **Ledger/NAV:** no cash on verify; NAV via `ecosystemCreditsNavCents`.
- **Source symbols:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemEvidenceValid`, `#verifyEcosystemCreditsFromState`, `#verifyEcosystemCreditsForYear`.
- **Evidence class:** source-verified.

Hand-built `practiceVerified` or `loggedActions` flags cannot pass: the public tool does not accept `practiceVerified`, and `ecosystemEvidenceValid` requires every logged action to exist as an agent-filed operations-log entry with the same target field (`ecosystem-markets.ts:217-225`). Stale dated records are rejected by the field/practice evidence check. Fully functional.
