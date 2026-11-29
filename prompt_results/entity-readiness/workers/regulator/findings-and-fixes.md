# Regulator counterparty — findings and fixes (source-first re-audit)

Status re-derived from current source. Evidence class for every item is **source-verified** unless marked otherwise.

### Open — R-01 (Medium) — One-hit-per-day regulator suppression is unreachable

`reputation.ts#adjustReputation:212-222` suppresses a negative regulator adjustment only when a same-day mark's key `kind` satisfies `reason === kind || reason.startsWith(kind + ' ')` (`:217-220`). `recordViolationReputation:270-293` calls it with reason `violation: <kind>` (`:281`) while writing the mark under key `<kind>` (`:289`). A reason of `violation: application_records` can never equal `application_records` nor start with `application_records `, so every same-day repeat applies a second hit. The practical double-count on a filing penalty is avoided elsewhere (`compliance.ts#sweepComplianceFilings` never re-applies `reputationDelta`), so this is a dead safety seam rather than an observed money/reputation exploit.

- **Fix:** `src/farmbench/engine/reputation.ts#adjustReputation:217-220` — match the bare kind carried in the reason, e.g. `const violated = reason === kind || reason === \`violation: ${kind}\` || reason.startsWith(\`violation: ${kind} \`);` (or pass the bare kind from `#recordViolationReputation`).
- **Positive regression:** two `recordViolationReputation(state, 'application_records')` calls on the same day apply one −4 hit.
- **Negative regression:** two same-day calls apply −8; the test must fail after the fix.

### Open — R-02 (Low) — No regulator-specific status slice in observation

Observation exposes a generic counterparty slice (`observe-views.ts:754-763`) and a `marketReport` slice when rhythm is enabled, but nothing that names `COUNTERPARTY.regulator`, its band, open obligations or the next filing/enabling tool. A late filing is visible as a notice (`compliance.ts` notices) but not as a standing dashboard row.

- **Fix:** `src/farmbench/engine/observe-views.ts` — add a `regulator` slice sourced from `getReputationScore(state, COUNTERPARTY.regulator)`, `reputationBand`, outstanding `applications` markers and the next enabling tool.
- **Positive regression:** a late filing surfaces regulator score, band, penalty and next enabling tool in observation.
- **Negative regression:** the filing remains notice-only with no standing row; the test must fail after the fix.

## Resolved items (not open findings)

- **Regulator standing now changes price and terms** — `buyer-standing.ts#regulatorComplianceFactor:60-72` applied at `:100`, `:112`, `:115`. [source-verified]
- **Violation hit magnitude and marking** — `reputation.ts#recordViolationReputation:270-293` (−12 severe, −4 otherwise, keyed marks). [source-verified]
- **Filing penalty double-count avoidance** — `compliance.ts#sweepComplianceFilings` reports but does not re-apply the schedule delta. [source-verified]
- **Identity/catalog** — `COUNTERPARTY.regulator` pre-seeded by `reputation.ts#createReputationState`. [source-verified]
