# Verification — insurance adjuster

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime **not re-probed** (no dispatcher probe authorized;
`bun test`, the check chain, model providers and the `lat` CLI were not run).

## What was verified (source-verified)

- Tool surface and registration: `tools/registry/insurance.ts:112-1374`;
  `tools/registry.ts:170`; `providerVisibleTools`/`exportToolSchemas`
  (`registry.ts:778,844`); `get_insurance_status` in
  `tools/registry/observe.ts:1186-1269`.
- Adjuster descriptor and standing neutrality: `insurance-engine.ts:66-89`.
- RMA deadlines: `insurance-engine.ts:51-56`, `calibrated-finance.ts:216-225`.
- Prevented-planting event IDs: `insurance-engine.ts:92-100`.
- 72-hour notice, 7-day hold, document readiness: `insurance-engine.ts:753-756,780-894`.
- Appeal decision and denial lookup: `insurance-engine.ts:552-750`.
- Premium billing and year-end indemnity settlement:
  `finance/insurance-night.ts:56-128,131-367`.
- Non-crop claim payout and guards: `tools/registry/insurance.ts:903-1374`.
- Invariants: `engine/state/invariants-insurance.ts:13-124`,
  wired at `engine/state/invariants.ts:96`.

## What was not verified

- Any runtime dispatcher path, including the four appeal outcomes on a real state.
- A fixed-seed 365-day run reaching terminal state.
- Economic profitability (premium vs indemnity).
- The `scoreFarmRun` receivable/net-worth line.
- Cross-outlet lien-free consistency for every sale outlet.

## Queries used

- `grep INSURANCE_CLAIM_BLOCKED|INSURANCE_CLAIM_FILED|INSURANCE_CLAIM_LATE|indemnityCentsFromPolicy|INSURANCE_ADJUSTER_SERVICE` over `src/farmbench/**/*.ts`.
- `grep get_insurance_status|insuranceToolEntries` over `src/farmbench/**/*.ts`.
- `grep insurance|policies` in `engine/state/invariants-foundation.ts`,
  `engine/state/invariants.ts`.
- `grep salesClosingDay|acreageReportDay|premiumDueDay|dec10CutoffDay` in
  `engine/calibrated-finance.ts`.
- Direct reads of `insurance-engine.ts`, `registry/insurance.ts`,
  `insurance-night.ts`, `observe.ts`.

## Evidence summary

| Evidence class | Count in this audit |
|---|---|
| source-verified | All stage traces and findings |
| committed-artifact | none used to establish current status |
| runtime-probed | none |
| historical | Prompt implementation notes only, and partly stale (INS-6) |

## Conclusion

Technical support: **Partially functional**. Economic viability: **Not
established**. Overall: **Partially functional**.
