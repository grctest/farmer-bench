# CRP conservation reserve program (`crp`) readiness audit

Entity: `crp` - a conservation enrolment on program-eligible parcels with a
published 10-15-year contract term and an annual rental payment.
Scope: identity/terms, eligibility and enrolment, acreage/deadlines/records,
payment computation, Night posting and once-only settlement, live path versus
advisory, observation/alerts, profit/invariants/repeatability.

## Evidence setup

- Seed 42, ruleset `standard`, opening scenario "standard diversified farm"
  (`src/farmbench/engine/scenario.ts#buildStartingState`), horizon 365 days,
  persona: an AI agent playing one full season enrolling in CRP.
- **No runtime probe was performed.** Every claim is `source-verified`,
  `committed-artifact`, `historical`, or explicitly labelled source-derived
  arithmetic / not re-probed.
- Reachability context (source-verified): the only catalog parcel carrying the
  `program_eligible` feature is `crp_ready_strip_35` (35 acres, 180,000c/acre)
  in `src/farmbench/catalog/data/parcels.json`, and it is sold at auction
  `auction_crp_ready_sale` (opens day 120, closes day 135, reserve 6,300,000c)
  in `src/farmbench/catalog/data/land-auctions/auctions.json`. The standard
  opening farm holds no program-eligible parcel, so a CRP loop requires
  winning that sale (opening cash 10,000,000c, `scenario.ts:83`, `:767`).
- Source read: `src/farmbench/tools/registry/leases.ts`,
  `src/farmbench/engine/finance/transfers-night.ts`,
  `src/farmbench/engine/calibrated-finance.ts`,
  `src/farmbench/engine/programs.ts`,
  `src/farmbench/tools/registry/land-auctions.ts`,
  `src/farmbench/tools/registry/observe.ts`,
  `src/farmbench/engine/observe-alerts.ts`,
  `src/farmbench/engine/observe-views.ts`,
  `src/farmbench/tools/registry-work-order-planting.ts`,
  `src/farmbench/engine/agronomy.ts`,
  `src/farmbench/engine/finance/obligations-night.ts`,
  `src/farmbench/engine/finance-system.ts`,
  `src/farmbench/engine/state/invariants-extra.ts`,
  plus `lat.md/information-programs.md`, `lat.md/compliance-trade.md`,
  `lat.md/land-water.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`.
- The previous run's folder contents were replaced by this audit.

## Overall verdict

**Partially functional.**

Separate results:

- **Technical support:** the live loop exists: acquire a program-eligible
  parcel, enroll with `enroll_crp`, receive the annual rental in Night
  (`crpRentalNight`), and lose it on a planted-cover breach. Real gates:
  catalog `program_eligible` flag, held-parcel + active-lease rule, timely
  current-year acreage report, stacking rules. Gaps: no contract term is
  persisted, so the advertised 10-15-year commitment is unenforceable and
  `unenroll_crp` is free; no signup window is enforced; `enrollmentEffects` is
  reported but not applied; one planting on a CRP parcel records a permanent
  violation that blocks unrelated program eligibility forever; observation is
  post-enrolment only. Runtime behavior is **not re-probed**.
- **Economic result:** 35 acres at the calibrated midpoint 26,750c/acre pays
  936,250c/year under the 5,000,000c annual cap, against a 6,300,000c reserve
  plus 126,000c closing cost. The rental is not sequestered (unlike ARC/PLC).
  Actual seed-42 profitability is **not re-probed** and not established here.

## Gate summary

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass with a schema-parity gap | `enroll_crp` registered once; provider schema omits `leaseId` |
| Reachable | Pass with a state prerequisite | requires winning the day-120..135 auction for the only `program_eligible` parcel |
| Executed | Pass | real handler, real Night caller |
| Effective | Partial | term not persisted, effects report not applied, violation permanent |
| Observable and recoverable | Partial | post-enrolment only; payment deadline points at an odd tool |
| Settled and durable | Pass with notes | marker plus per-parcel ledger once key; no receivable |
| Repeatable and economical | Partial | annual marker repeats; economics attractive but not established |

## Findings

Counts: **Critical 0 - High 1 - Medium 4 - Low 4** (9 findings).
See [findings-and-fixes.md](findings-and-fixes.md).

## Files

- `stage-01-identity-and-terms.md`
- `stage-02-eligibility-and-enrolment.md`
- `stage-03-acreage-deadlines-records.md`
- `stage-04-payment-computation.md`
- `stage-05-night-posting-and-once-only.md`
- `stage-06-live-path-versus-advisory.md`
- `stage-07-observation-and-alerts.md`
- `stage-08-profit-invariants-repeatability.md`
- `findings-and-fixes.md`
- `verification.md`
