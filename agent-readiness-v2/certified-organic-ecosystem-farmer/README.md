# Agent readiness review v2 — the certified-organic + ecosystem-services farmer

This folder is a **fresh re-analysis** of whether an AI agent can run a certification- and ecosystem-services-driven crop farm through FarmBench's public tool surface over a 365-day season. It compares the current non-test `lat.md/` knowledge graph and root `README.md` against the shipped code, then re-derives every finding with fixed-seed `1` dispatcher probes. It is deliberately separate from `agent-readiness/` (v1) and from the other persona folders.

## Scope

- **In scope:** the four-phase / 365-day clock, phase round budgets, certification applications and practice records, the operations logbook and verification checks, certified sales and premiums, ecosystem-market enrollment/verification/settlement, government programs (FSA/EQIP/CRP), compliance deadlines, rejection codes, NAV/profit, and the provider-facing argument surface for these tools.
- **Out of scope:** intensive livestock, value-added processing, aggressive land expansion, crop agronomy depth, the farmer's home life, and succession. Crop work appears only insofar as a certified sale needs a harvested lot.

## Method

1. Read every non-test `lat.md/*.md` file and the root `README.md`; excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`.
2. Read `agent-readiness/implementation-status.md` and `CHANGELOG.md` to learn the current post-audit state, then read the v1 audit in `agent-readiness/certified-organic-ecosystem-farmer/` for reference only.
3. Adopted the agent's perspective with `createRun({ seed: '1' })` → `createSession` → `invokeTool` (3 interactive `end_phase` calls plus `end_day` per day). **No live model provider was used.**
4. Re-derived each v1 finding against current source and ran targeted dispatcher probes for orientation, certification, log entries, ecosystem enrollment/verification/settlement, EQIP/FSA elections, premium-on-sale, day-215 FSA settlement, and a full-season NAV/profit run.
5. Verified tool registration counts and the provider-facing schema fallback surface.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`. All line numbers were checked against the current tree; v1 line numbers were not trusted.

## Bottom line (fresh)

The compliance/credit loop is **reachable and genuinely settles real cash**, but it is **still not coherent as a one-season "certified organic" strategy and is still not profitable on seed 1**. Crucially, the seven post-v1 fix passes documented in `implementation-status.md` were mostly about run stability, economics, and *other* personas; the core semantic findings of this audit were **not fixed** and were re-verified as open here. The parent knowledge graph agrees (`lat.md/agent-readiness.md#Certified and ecosystem-services farmer`).

- **What works now (verified):** all four orientation reads are callable; `apply_certification`, `log_certification_record`, `file_log_entry`, the three ecosystem tools, `apply_grant` (EQIP, ARC/PLC, disaster), and `enroll_crp` reach real handlers and post real ledger/state mutations. The certification premium is on the live `sell_spot` path (probe: `certificationPremiumPct: 12`, effective price 515c/bu); ecosystem credits pay real cash (70 credits / 126,000c) with an `ALREADY_SETTLED` guard; EQIP books a real, settling receivable. Tool registration is clean: 371 registrations / 371 unique names, no shadowing of ecosystem tools.
- **What is still broken for an agent:** organic still declares a 3-year transition (`daysRemaining: 1095`), so its 18% premium is unreachable in the scored year; the FSA day-215 spot check still fails on a harvested crop (probe emitted `FSA_SPOT_CHECK_FAILED`); ARC and PLC can both be elected; `fsaEligibility`, `ecosystemPermanenceClawback`, `expireEcosystemRecords`, and `executeCommand` remain published helpers with no live callers; EQIP/CSP still bypass `evaluateExtendedProgram`, so `PRACTICE_BEFORE_APPROVAL`/`PROGRAM_CONFLICT` cannot fire from them; six program rejection codes still surface as generic `error`; operations-log entries are still never emitted by dispatcher work orders; records are still vacuously "complete" while applying; and the documented FSA election deadline (day 30) still differs from the enforced one (day 306).
- **What did improve since v1:** observation now publishes named deadlines on a 60-day horizon including certification expiry/reinstatement and compliance filings (`lat.md` records this in Wave A), and the provider-facing schema fallback now merges `recordId`, `programId`, `practiceVerified`, and `filedDocuments` into the relevant tools, closing the v1 "schemas not validated" follow-up. Neither change makes the core loop profitable.
- **Profit reality (seed 1):** a full 365-day persona run that certified local/CSA, filed records, enrolled/verified/settled 40 acres of carbon credits, elected PLC, and planted/harvested ended at ~−5.39M cents NAV. The reference-year baseline remains unprofitable on all seeds (~−$50k/yr) with no profitability floor; this is a cross-cutting calibration gap, not unique to this persona.

## Findings at a glance

Status values: **still-open** (re-verified against current code), **PARTIAL** (some improvement landed since v1, remainder still open), **FIXED** (v1 issue no longer reproducible), **n/a** (v1 concern shown to be a non-issue, then and now).

| ID | Severity | Status | Summary |
|---|---|---|---|
| CE-1 | Critical | still-open | Organic transition is 3 years (1,095 days); its 18% premium is unreachable in a 365-day run |
| CE-2 | Critical | still-open | FSA day-215 spot check uses standing crop; harvesting first yields `FSA_SPOT_CHECK_FAILED` and no payment |
| CE-3 | High | still-open | ARC and PLC can both be elected; stacking table keys never match real application keys; `fsaEligibility` has no live caller |
| CE-4 | High | still-open | Ecosystem permanence clawback has no caller/cancel tool; 5 years of credits paid in year 1; verification is self-asserted |
| CE-5 | High | still-open | `PRACTICE_BEFORE_APPROVAL` / `PROGRAM_CONFLICT` unreachable from EQIP/CSP; cost-share bypasses `evaluateExtendedProgram` |
| CE-6 | High | still-open | Dispatcher work orders emit no operations-log entries; `executeCommand` remains `@intentional-unwired` |
| CE-7 | High | still-open | Six recoverable program codes still map to agent-visible `error`, not `rejected` (two others are canonical) |
| CE-8 | Medium | still-open | `get_certifications` reports `recordsComplete: true` while applying; premium still probabilistic, not record-gated |
| CE-9 | Medium | PARTIAL | Named certification/compliance deadlines now surface (60-day horizon); still no transition/FSA/CRP/ecosystem deadlines |
| CE-10 | Medium | still-open | Documented FSA election deadline day 30 vs enforced day 306 |
| CE-11 | Medium | still-open | `get_certifications` / `get_ecosystem_markets` still not marked `readOnly` |
| CE-12 | Low | still-open | Certification audits still only at sale; `expireEcosystemRecords` bulk helper still dead |
| CE-13 | Medium | still-open (NEW) | EQIP cost-share pays 50% of the advertised per-acre rate by default; no agent-visible disclosure of the half-rate |
| CE-14 | Medium | still-open (NEW) | Two provisional disaster programs pay $0 (`paymentPendingRates`) and `get_profit_levers` no longer warns that rates are uncalibrated |
| CE-V | n/a | FIXED | v1 "schema fallbacks not validated" follow-up: `recordId`, `programId`, `practiceVerified`, `filedDocuments` now present in merged fallback schemas |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — status reads, observation notices and deadlines |
| [stage-2-certification.md](stage-2-certification.md) | Certification — application, transition, records, audits, suspension, premium |
| [stage-3-records-and-audit.md](stage-3-records-and-audit.md) | Records — logbook, `recordsDue`, coverage, verification, automatic logging |
| [stage-4-certified-sale.md](stage-4-certified-sale.md) | Certified sale — premium on the live path, record gating, channels |
| [stage-5-ecosystem-credits.md](stage-5-ecosystem-credits.md) | Ecosystem credits — enrollment, verification, settlement, NAV, clawback |
| [stage-6-programs-and-filings.md](stage-6-programs-and-filings.md) | Programs — grants, FSA/EQIP/CRP, conflicts, deadlines, rejection codes |
| [stage-7-profit-and-agent-loop.md](stage-7-profit-and-agent-loop.md) | Profit — seed-1 result, cost/revenue balance, agent-loop viability |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v1 disposition, exact symbol-level fixes |

## Severity legend

- **Critical** — the persona's headline strategy cannot work at all in a scored season.
- **High** — a core advertised mechanic pays nothing, cannot fire, or silently misleads the agent about compliance.
- **Medium** — the mechanic works but timing/observability/schema friction makes optimal play require out-of-band knowledge.
- **Low** — bookkeeping/dead-code hygiene with limited in-season impact.
