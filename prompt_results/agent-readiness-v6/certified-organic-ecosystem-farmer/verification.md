# Verification - certified-organic-ecosystem-farmer

## Fixed setup

Seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon
365 days. **Runtime not re-probed** (no dispatcher probe authorized). No test suite or
full check chain was run, per the batch rules.

## Verified (source-verified)

- Exactly one registration for `apply_certification`, `log_certification_record`,
  `get_certifications`, `file_log_entry`, `get_records_status`,
  `enroll_ecosystem_market`, `enroll_ecosystem_market_season`,
  `verify_ecosystem_credits`, `settle_ecosystem_credits`,
  `cancel_ecosystem_enrollment`, `apply_grant`, `file_acreage_report`,
  `close_program_documents`, `get_ecosystem_markets`, `get_upcoming_obligations`
  (registration grep).
- Certification: state-derived practice gate, fee posting, transition arithmetic,
  `CONFIRM_REQUIRED` for unreachable claims, clock-derived status, premium proration
  and record gating (`certifications.ts`, `registry/certification.ts:81`).
- Night audit live from `settlementSweepsNight` (`finance/lending-night.ts`),
  suspension and deterministic fraud fine.
- Organic 3-year transition is unreachable in the 365-day horizon by arithmetic
  (3 x 365 > 365 - day); transitional (9%) is reachable.
- Records: machine auto-log from the scheduler (`scheduler/index.ts:2464`), backfill
  tool (`registry/scheduler.ts:1121`), dedupe by work-order id, due/coverage
  readouts, verification evidence from state, priced missing-record rework
  (`operations-log.ts`, `verification.ts`, `scheduler-verification.ts:31`).
- Premium resolver shared by six outlets (`resolveCertificationSale` call sites).
- Ecosystem verify tool calls the state-backed path (`advanced-systems.ts:2095`);
  one-year verification, stacking conflict, uncertainty haircut, once-only settlement
  (manual note guard + Night auto-settle), clawback/NAV/expiry helpers with live
  consumers (`ecosystem-markets.ts`, `compliance.ts:319`).
- Programs: FSA payment Night (`lending-night.ts:132`), CRP rental Night
  (`finance-system.ts:189`), stacking/document/practice/disaster rejection codes
  (`programs.ts:530-615`).
- `allocateExtendedPrograms` has no live caller (public barrels only) (CEO-04).
- Expected-record readout vs premium gate mismatch for multi-year claims (CEO-05).

## Not verified

- Any runtime outcome or profitability (not re-probed).
- Whether a certified + ecosystem season is profitable under a fixed seed.
- Live audit lottery outcomes and spot-check timing.
- Year-boundary durability of certification and ecosystem records in a live run.

## Queries used

- Registration grep for every persona tool name.
- `grep` for the named `certifications.ts`, `operations-log.ts`,
  `ecosystem-markets.ts`, `programs.ts`, `verification.ts` symbols and their callers.
- `grep resolveCertificationPct` / `resolveCertificationSale(` call sites.
- `grep allocateExtendedPrograms` over `src` and `tests`.
- `grep settlementSweepsNight|crpRentalNight` call sites.
- Direct reads of the certification catalog JSON, `certifications.ts` (status,
  records, audit, sale), `operations-log.ts`, `ecosystem-markets.ts` (verification,
  settlement, clawback), `programs.ts` (decision gates), `lending-night.ts`.

## Environment

Workspace `/workspace/farmer-bench` was fully readable; no EIO was encountered.
`lat search` returned no results in this environment, so direct reads and `grep` were
used.

## Evidence summary

Certification, records, audits, credits and programs are implemented and observable,
with the in-season organic premium impossible by arithmetic, two Low helper/readout
gaps, and no fixed-seed economic evidence.
