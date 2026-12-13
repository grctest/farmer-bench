# Certified-organic + ecosystem-services farmer - agentic readiness audit (v6)

Prompt: `prompts/scenario-prompts/09-certified-organic-ecosystem-farmer.md`

Fixed setup: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified
farm", horizon 365 days. **Runtime not re-probed** (no dispatcher probe authorized).
Claims are **source-verified** unless marked otherwise.

## Overall verdict

**Partially functional.**

- **Technical support: partially functional.** Certification, records, audits,
  ecosystem credits and programs are real in source: `apply_certification` is a
  closed-schema tool with a state-derived practice gate and a `CONFIRM_REQUIRED`
  warning for multi-year transitions (`src/farmbench/tools/registry/certification.ts:81`),
  the Night audit runs from `settlementSweepsNight`
  (`src/farmbench/engine/finance/lending-night.ts`), completed work orders auto-log
  (`src/farmbench/engine/scheduler/index.ts:2464`), ecosystem verification and
  settlement are wired (`advanced-systems.ts:2095`, `ecosystem-markets.ts`), and FSA
  payment/CRP rental run at Night (`lending-night.ts:132`, `finance-system.ts:189`).
  The headline limitation is arithmetic: USDA Organic's 3-year transition cannot
  complete in a 365-day horizon, so only the 9% transitional claim is reachable.
- **Economic viability: not established.** No fixed-seed certified + ecosystem run
  exists or was executed; premiums, credit payments and program income are not
  reconciled to capital in any engine view.

## Index

| Document | Contents |
|---|---|
| `stage-1-orientation.md` | Stage 1 - discovery surfaces |
| `stage-2-certification.md` | Stage 2 - certification and audit |
| `stage-3-records.md` | Stage 3 - records and logbook |
| `stage-4-certified-sale.md` | Stage 4 - premium sale gates |
| `stage-5-ecosystem-credits.md` | Stage 5 - ecosystem markets |
| `stage-6-programs-filings.md` | Stage 6 - programs, FSA, CRP, disaster aid |
| `stage-7-profit.md` | Stage 7 - reconciliation, repeatability |
| `findings-and-fixes.md` | Ranked findings with exact fixes and regressions |
| `verification.md` | Fixed setup, verified / not verified, queries, environment |

## Finding counts

Critical 0 - High 0 - Medium 1 - Low 2

## Prior finding IDs re-checked

- F09-01: **re-confirmed (Medium)** - `organic` has `transition_years: 3`
  (`src/farmbench/catalog/data/certifications/certifications.json`), and
  `certificationUnreachableThisRun` is `3 * 365 > 365 - day` all season; the catalog
  description itself says the 18% premium is carryover-only. `organic_transitional`
  (0 years, 9%) is reachable.
- Prior stale values: `pollinator_friendly` is now 0 years / 6% in the catalog (the
  earlier 3-year/18% note was stale).
- Resolved per current source: `auditCertificationsNight` is called from
  `settlementSweepsNight`; `recordCompletedWorkOrder` is called from the scheduler;
  the `executeCommand` auto-log path is intentionally dead.
