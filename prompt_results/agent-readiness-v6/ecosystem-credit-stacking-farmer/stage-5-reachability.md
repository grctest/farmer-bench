# Stage 5 - Reachability

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Evidence matrix

| Gate | Result | Evidence | Class |
|------|--------|----------|-------|
| Exposed | Pass | `enroll_ecosystem_market` (`advanced-systems.ts:1579`), `enroll_ecosystem_market_season` (`programs.ts:1013`), `verify_ecosystem_credits`, `settle_ecosystem_credits`, `cancel_ecosystem_enrollment` | source-verified |
| Reachable | Pass | `get_ecosystem_markets` and profit levers point at the tools; fee requires cash | source-verified |
| Executed | Pass | handlers mutate records | source-verified |
| Effective | Pass | season path uses a 1-year term so settlement fits the horizon (`ecosystem-markets.ts:68-75,408-415`) | source-verified |
| Observable/recoverable | Pass | NAV/clawback readout (`advanced-systems.ts:265-276`); rejection reasons | source-verified |
| Settled/durable | Pass | records expire and settle at term end (`ecosystem-markets.ts:666-758`) | source-verified |
| Repeatable | Pass | a second season creates a new record; stacking conflict is per field-year (`287-298`) | source-verified |

## Trace

- **Tool/schema:** enrolment (annual/season), verify, settle, cancel.
- **Registration/availability:** annual surface in `advancedSystemsToolEntries`; season/cancel in `programsToolEntries`; exactly one registration per public name.
- **Handler:** entries above.
- **Engine mutation:** record creation, verification, settlement, cancellation.
- **Scheduler/Night:** `compliance.ts:321` expiry/settlement.
- **Persisted state/invariants:** `ecosystemMarkets.records`; `assertAdvancedSystemsState`.
- **Observation/alert:** `get_ecosystem_markets` per-record NAV and pending clawback; notices on settlement/expiry.
- **Ledger/NAV:** registry fee at enrolment; payment at settlement; clawback at cancel.
- **Source symbols:** `src/farmbench/tools/registry/programs.ts#programsToolEntries`, `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`, `src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecordsForState`.
- **Evidence class:** source-verified.

A second season re-enrols without carrying payment forward because payment/NAV dedupe is per record (`settledYearIndex`/`note`), and the field-year stacking guard only compares records with the same `startedYearIndex`. Fully functional.
