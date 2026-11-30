# Stage 5 — Lapse

`policyActive` plus `nonCropLapsedYear`/`nonCropReEnrolledYear` blocks a claim in a lapsed year and the denial is observable; an expired shock/policy cannot pay. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | policy status/quote tools publish `lapsedYearIndex`/`policyActive` |
| Reachable | Pass | lapse marker recorded in `programsState.applications` |
| Executed | Pass | `policyActive:156-185` gates `claimPayoutCents` |
| Effective | Pass | lapsed claim → `payout = 0` → `CLAIM_DENIED` with reason |
| Observable | Pass | `registry/insurance.ts:786`, `:1102` and `observe-alerts.ts:634` publish lapse index |
| Settled/durable | Pass | lapse/re-enrol markers persisted across year boundary |
| Repeatable | Pass | re-enrol marker restores coverage only from its year forward |

## Complete trace

- **Public tool / schema:** policy status / claim tools; `lapsedYearIndex` in readouts.
- **Registration / predicate:** `insuranceToolEntries`; `nonCropLapsedYear` imported at `registry/insurance.ts:41` and `registry/observe.ts:45`.
- **Handler:** `registry/insurance.ts:780-789` (quote) and `:1096-1105` (claim) build year context from lapse/re-enrol markers.
- **Engine mutation:** `policyActive:156-185` compares `lapsedYearIndex < yearIndex` and requires `reEnrolledYearIndex >= yearIndex`; `nonCropLapsedYear:188-204` parses `noncrop_lapsed:<policyId>:<year>`.
- **Scheduler / Night:** `insurance-night.ts` advances expiry/lapse; markers persist.
- **Persisted state / invariants:** `programsState.applications`, `invariants-insurance.ts`.
- **Observation / alert:** `lapsedYearIndex` and `CLAIM_DENIED` reason `policy lapsed; re-enrol before claiming` (:1125).
- **Ledger / NAV:** denied claim posts nothing.
- **Source symbols:** `non-crop-insurance.ts#policyActive:156`, `#nonCropLapsedYear:188`, `#nonCropReEnrolledYear:207`; `registry/insurance.ts:786`, `:1102`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `claimNoticeMet`, `noticedLossDay`, `underwriterInspection` (0 callers), `indemnityCentsFromPolicy`. Historical stage analysis above is retained.
