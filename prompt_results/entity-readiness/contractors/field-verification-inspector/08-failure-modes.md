# Stage 8 — Cancellation, penalties and failure modes

**Verdict: Pass with findings.** Re-runs, unknown ids, phase/state failures and ISSUE outcomes are specific and non-destructive; the advertised rework→clean recovery path is nevertheless dead (VER-H2).

## Evidence matrix

| Rejection / outcome | Code / reason | Source | Evidence class |
|---|---|---|---|
| Unknown/non-complete prior order | `UNKNOWN_WORK_ORDER`, `WORK_ORDER_NOT_COMPLETE` (+ `requiredStatus`) | `scheduler.ts:669-683` | source-verified |
| Unknown zone | `ZONE_NOT_FOUND` with `fieldId`, `zoneId` | `scheduler.ts:694-699` | source-verified |
| Invalid check kind | `VALIDATION_ERROR` + `validCheckKinds` | `scheduler.ts:713-722` | source-verified |
| Machine missing/out of service | `UNKNOWN_ID`, `MACHINE_OUT_OF_SERVICE` | `scheduler.ts:751-760` | source-verified |
| Operator missing/exhausted | `NO_OPERATOR` (+ `manage_workforce`), `OPERATOR_EXHAUSTED` | `scheduler.ts:775-791` | source-verified |
| Capacity | `OVER_CAPACITY` + `end_phase` | `scheduler.ts:884-897` | source-verified |
| Bad condition / low skill / wet grain / no evidence | `worn_machine:`, `low_skill_setup`, `high_moisture_storage`, `missing_record:`, `NO_MOISTURE_READING`, `NO_RATION_RECORD`, `no_filed_practice:` | `verification.ts:293-577`, `:613-625`; `ecosystem-markets.ts:657-662` | source-verified |
| Duplicate same-day check | `OK` with `duplicate: true`, unchanged state | `scheduler.ts:723-740` | source-verified |
| ISSUE notice and priced cure | `NOTICE-VERIFY-<id>`, `downstreamCode` | `scheduler.ts:956-1135` | source-verified |

## Complete trace

- **Tool/action & schema:** `verify_field`; `verify_ecosystem_credits` returns `REJECTED` with `reasons` for a failed claim (`advanced-systems.ts:2280-2289`); `recordChainAudit` downgrades unevidenced `complete` to `missing` (`chain-audit.ts:138-146`).
- **Registration/availability:** as stage 1.
- **Handler:** all early returns carry the original `state` unchanged except `OVER_CAPACITY` (returns `activated.state`, stage 5).
- **Engine mutation:** ISSUE downstream effects are priced once; no failure path posts a credit (`verification.ts:800-804` requires all gates clean).
- **Scheduler/Night:** no cancellation tool for a verify check; the `-V` order is completed inline, so there is no dangling charge with no result.
- **Persistence/invariants:** failed checks still persist an ISSUE outcome; `assertVerificationState` validates it.
- **Observation/alert:** specific reason strings and enabling tools are returned; no harness-crash path for the listed guards (all handler-level returns).
- **Ledger/NAV:** a failed path cannot mint the clean credit; correction postings are balanced.
- **Evidence class:** source-verified.

## Findings

- VER-H2 (High): recheck PASS cannot clear an earlier ISSUE because no caller sets `reworkComplete`.
- VER-C1 (Critical): even a fully clean record cannot mint the credit.
