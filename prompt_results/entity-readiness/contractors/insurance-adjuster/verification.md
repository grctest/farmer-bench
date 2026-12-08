# Verification — insurance adjuster

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime **not re-probed** (no dispatcher probe authorized;
`bun test`, the check chain, model providers and the `lat` CLI were not run).

## What was verified (source-verified)

- Tool surface and registration: `tools/registry/insurance.ts:112-1375`;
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
- Non-crop claim payout and guards: `tools/registry/insurance.ts:903-1375`.
- Invariants: `engine/state/invariants-insurance.ts:13-129`,
  wired at `engine/state/invariants.ts:96` (import) and `:127` (call).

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

## Enhancement pass

Re-verified every material claim in `findings-and-fixes.md` and the stage
documents against current source.

- **Re-verified (source-verified):** INS-1 (caller `lossDay`,
  `insurance.ts:410-421,462-472`), INS-2 (`insurance-engine.ts:566`,
  `insurance.ts:816-817`, `findInsuranceClaimDenial` `691-738`,
  `insurance-night.ts:322-337`), INS-3 (`insurance.ts:616-690,738`),
  INS-4 (`insurance.ts:489-506,542-568`, `insurance-engine.ts:835-844`),
  INS-5 (`insurance-engine.ts:197-201` vs `calibrated-finance.ts:216-225`),
  INS-6 (`insurance.ts:559-571`, `tool-codes.ts:185,270`, `observe.ts:1254`).
- **Corrected:** INS-2 (the tool now passes `denialDay`; the engine still
  anchors the deadline on `lossDay`; the denial is not findable after the year
  boundary). INS-5 line range corrected to `197-201`.
- **Invalidated:** none.
- **New:** NEW-01 (per-event prevented-planting payment, no cumulative acre
  cap: `insurance.ts:666-706`, `insurance-engine.ts:438-550`), NEW-02
  (`insurance_maintained` covenant after the premium due day:
  `insurance-engine.ts:31-48`, `lender.ts:956`, `insurance-night.ts:66-74`).
- **Stage docs edited:** `stage-02-what-it-does.md` (stale prevented-planting
  Night owner: `insurance-night.ts:480-548` no longer exists; current owner is
  `insurance-engine.ts#settleDuePreventedPlanting` called from
  `lending-night.ts:126`); `stage-07-service-quality.md` (the `late`/`accepted`
  appeal outcomes are unreachable for a settlement denial, not merely late).
- **Could not be re-verified:** any runtime behaviour, the scoring receivable
  line, cross-outlet lien consistency (unchanged from the original audit).

Queries added in this pass: `grep settleDuePreventedPlanting`,
`grep insuranceBillingNight|insuranceSettlementNight`,
`grep cropPolicyActiveFor`, `grep CLAIM_LATE`,
`grep insuranceDenialNotice|INSURANCE_CLAIM_DENIED|claimDenialNotice`,
`grep MAX_CONSULTATIONS`, plus direct reads of `insurance-engine.ts`,
`tools/registry/insurance.ts`, `finance/insurance-night.ts`,
`state/invariants-insurance.ts`, `calibrated-finance.ts:190-276`,
`lender.ts` and `disaster-aid.ts`.

Evidence classes in this pass: source-verified only; no runtime probe, no
committed artifact, no historical evidence used for current status.
