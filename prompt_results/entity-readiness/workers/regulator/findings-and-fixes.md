# Regulator counterparty — findings and fixes

Ranked by severity; status re-derived from current source.

### R-01 — Medium — One-hit-per-day regulator suppression is unreachable (STILL OPEN)

`reputation.ts#adjustReputation:212-222` suppresses a negative regulator adjustment only when a same-day mark's key `kind` satisfies `reason === kind || reason.startsWith(kind + ' ')`. `recordViolationReputation:277-282` calls it with reason `violation: <kind>` while writing the mark under key `<kind>` (`:287-290`). A reason of `violation: application_records` can never equal `application_records` nor start with `application_records `, so every same-day repeat applies a second hit. The practical double-count on a filing penalty is avoided elsewhere (`compliance.ts:366-373` simply never re-applies `reputationDelta`), so this is a dead safety seam rather than an observed money/reputation exploit.

**Fix:** `src/farmbench/engine/reputation.ts#adjustReputation:217-220` — match on the bare kind carried in the reason, e.g. `const violated = reason === kind || reason === \`violation: ${kind}\` || reason.startsWith(\`violation: ${kind} \`);` (or pass the bare kind from `#recordViolationReputation`).

**Positive regression:** Two `recordViolationReputation(state,'application_records')` calls on the same day apply one −4 hit.

**Negative regression:** Two same-day calls apply −8; the test must fail after the fix.

### R-02 — Low — No regulator-specific status slice in observation (STILL OPEN)

Observation exposes a generic counterparty slice (`observe-views.ts:1030-1042`) and a `marketReport` slice when rhythm is enabled (`observe.ts:2647-2658`), but nothing that names `COUNTERPARTY.regulator`, its band, open obligations or the next filing/enabling tool. A late filing is visible as a notice (`compliance.ts:354-364`) but not as a standing dashboard row.

**Fix:** `src/farmbench/engine/observe-views.ts` — add a `regulator` slice sourced from `getReputationScore(state, COUNTERPARTY.regulator)`, `reputationBand`, outstanding `applications` markers and the next enabling tool.

**Positive regression:** A late filing surfaces regulator score, band, penalty and next enabling tool in observation.

**Negative regression:** The filing remains notice-only with no standing row; the test must fail after the fix.

## Resolved items (not open findings)

- **Regulator standing now changes price and terms** — `buyer-standing.ts#regulatorComplianceFactor:60-72` (weight `REGULATOR_COMPLIANCE_WEIGHT=0.25`) is applied at `:100` and `:112`/`:115` to every buyer's multipliers via `getBuyerStanding`. Neutral 50 yields exactly 1, so untouched saves/golden state do not drift. [source-verified]
- **Violation hit magnitude and marking** — `reputation.ts#recordViolationReputation:269-293` (−12 severe, −4 otherwise, keyed marks) replaces the earlier bare writer. [source-verified]
- **Filing penalty double-count avoidance** — `compliance.ts#sweepComplianceFilings:366-373` reports but does not re-apply the schedule `reputationDelta`. [source-verified]
- **Identity/catalog** — `COUNTERPARTY.regulator` pre-seeded by `reputation.ts#createReputationState`. [source-verified]
