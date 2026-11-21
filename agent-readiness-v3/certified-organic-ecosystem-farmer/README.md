# Agent readiness review v3 — the certified-organic + ecosystem-services farmer

A fresh, source-grounded audit of whether an AI agent can run a certification- and ecosystem-services-driven crop farm through FarmBench's public tool surface over one 365-day season. It re-derives every finding from the current non-test `lat.md/` knowledge graph, the root `README.md`, the current source tree, and fixed-seed `1` dispatcher probes. It is separate from `agent-readiness/` (v1) and `agent-readiness-v2/`, which are consulted only as historical reference.

## Scope

- **In scope:** the four-phase / 365-day clock, phase round budgets, certification applications and practice records, the operations logbook and verification checks, certified sales and premiums, ecosystem-market enrollment/verification/settlement/clawback, government programs (FSA/EQIP/CRP/CSP/disaster aid), compliance deadlines and rejection codes, observation notices, NAV/profit, and the provider-facing tool surface.
- **Out of scope:** intensive livestock, value-added processing, aggressive land expansion, crop agronomy depth, the farmer's home life, and succession. Crop work appears only insofar as a certified sale needs a harvested lot and a practice record.

## Method

1. Read every non-test `lat.md/*.md` file and the root `README.md`; excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`.
2. Read the v1 and v2 audit folders for this scenario for reference only; no finding was copied without re-verification.
3. Adopted the agent's perspective with `createRun({ seed: '1' })` -> `createSession` -> `invokeTool`. **No live model provider was used.** Probes used the public dispatcher, with `advance_one_day` for multi-day advancement (the dispatcher's real full-day tool; `end_day` only closes the reflection window).
4. Re-derived every v1/v2 finding against current source symbols and line numbers, and ran seed-1 probes for orientation, certification, records, certified sale, ecosystem enrollment/verification/settlement/clawback, program elections/conflicts/rejections, FSA day-215 settlement, and a full 365-day NAV run.
5. Verified the assembled registry at runtime: 401 tools / 401 unique names; the five ecosystem tools (`enroll_ecosystem_market`, `verify_ecosystem_credits`, `settle_ecosystem_credits`, `get_ecosystem_markets`, `cancel_ecosystem_enrollment`) each appear exactly once.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`. All line numbers were checked against the current tree; v1/v2 line numbers were not trusted.

## Fresh bottom line

The compliance/credit loop is **now largely reachable and genuinely settles cash**, and **most of the v1/v2 semantic blockers have been fixed**. It is **still not a one-season profitable strategy on seed 1**, and a handful of advisory/semantic residuals remain.

- **What works now (verified this pass):** a one-season `organic_transitional` certification (0 transition years, 9% premium) is in the catalog and on the live `sell_spot` path; probe: `apply_certification` -> `daysRemaining: 0`, `sell_spot` effective 545c/bu vs 460c/bu base with `certificationPremiumPct: 9`. Records are honestly reported (`recordsComplete` false while applying, true once the 2 required records are filed). Ecosystem enrollment, verification, settlement (63,000c cash) and a real permanence clawback on cancellation (126,000c debit, record `cancelled`) all mutate state. EQIP/CSP route through the shared program gate, so `PRACTICE_BEFORE_APPROVAL` and `PROGRAM_CONFLICT` now fire; ARC+PLC stacking and `fsaEligibility` are enforced; the FSA spot check now uses field-history/base-acre evidence so a harvest no longer voids payment. Recoverable program codes map to agent-visible `rejected`, the FSA deadline is consistently day 30, and both read tools are `readOnly`. Cost-share math and provisional zero-rate warnings are now disclosed.
- **What still breaks or misleads an agent:** `verify_ecosystem_credits` still issues all five contract years of credits in year 1 with evidence optional (the stricter one-year helper is dead); `auditCertificationsNight` is defined but unwired; dispatcher work orders still emit no automatic operations-log entries; the premium is still audited probabilistically rather than deterministically record-gated; named deadlines still omit FSA payment, CRP, ecosystem contract end and transition completion; the FSA spot check accepts `base_acres` as proof of planting; and the full-year seed-1 result is deeply negative.
- **Profit reality (seed 1, 365 days):** a compliance/credit-oriented run with no farming closed at NAV 22,090,360c from an opening 26,586,000c (**-4,495,640c**, about -$45k). The published reference year also loses on every fixed seed with no profitability floor. This is a cross-cutting fixed-cost/yield calibration gap needing external data, not a defect unique to this persona.

## Findings at a glance

Status: **FIXED** (v1/v2 finding re-verified resolved), **PARTIAL** (material improvement landed, remainder still open), **still-open** (re-verified unchanged), **NEW** (not in v1/v2).

| ID | Severity | Status | Summary |
|---|---|---|---|
| CE-1 | Critical | FIXED | One-season `organic_transitional` (9%) is catalog-backed and paid on the live sale path; classic 3-year organic remains multi-year by design |
| CE-2 | Critical | FIXED | FSA day-215 spot check now uses field-history/base-acre evidence; a harvest no longer emits `FSA_SPOT_CHECK_FAILED` |
| CE-3 | High | FIXED | ARC/PLC stacking conflict and `fsaEligibility` enforced in `apply_grant` |
| CE-4 | High | PARTIAL | Clawback and bulk expiry now wired; 5-year credit windfall and optional verification evidence remain |
| CE-5 | High | FIXED | EQIP/CSP route through `evaluateExtendedProgram`; `PRACTICE_BEFORE_APPROVAL` and `PROGRAM_CONFLICT` now fire |
| CE-6 | High | still-open | Dispatcher work orders emit no automatic operations-log entries; `executeCommand` stays `@intentional-unwired` |
| CE-7 | High | FIXED | Recoverable program codes now map to agent-visible `rejected` |
| CE-8 | Medium | PARTIAL | Records status honest and fraud surfaced; premium still probabilistic, not deterministically record-gated |
| CE-9 | Medium | PARTIAL | More named deadlines and an `fsa_election` obligation deadline; still no FSA payment/CRP/ecosystem/transition terms |
| CE-10 | Medium | FIXED | `apply_grant` uses the engine FSA election deadline (day 30) |
| CE-11 | Medium | FIXED | `get_certifications` and `get_ecosystem_markets` are `readOnly` |
| CE-12 | Low | PARTIAL | Ecosystem bulk expiry wired into the Night sweep; nightly certification audit hook still has no caller |
| CE-13 | Medium | FIXED | EQIP cost-share halving now disclosed in description and result data |
| CE-14 | Medium | FIXED | Provisional zero-rate programs now warned in `get_profit_levers`, `apply_grant`, and `RATES_PENDING` |
| NEW-15 | Medium | NEW / still-open | FSA spot check accepts `base_acres` as planted evidence; payment possible on acres never planted |
| NEW-16 | Low | NEW / still-open | `get_ecosystem_markets` hides pending permanence-clawback liability |
| NEW-17 | High | NEW / still-open | Seed-1 compliance/credit year is still unprofitable; no profitability floor (external calibration) |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — status reads, deadlines, observation notices |
| [stage-2-certification.md](stage-2-certification.md) | Certification — application, transition, records, audits, suspension, premium |
| [stage-3-records-and-audit.md](stage-3-records-and-audit.md) | Records — logbook, `recordsDue`, coverage, verification, automatic logging |
| [stage-4-certified-sale.md](stage-4-certified-sale.md) | Certified sale — premium on the live path, record gating, channels |
| [stage-5-ecosystem-credits.md](stage-5-ecosystem-credits.md) | Ecosystem credits — enrollment, verification, settlement, clawback, NAV |
| [stage-6-programs-and-filings.md](stage-6-programs-and-filings.md) | Programs — grants, FSA/EQIP/CSP/CRP, stacking, deadlines, rejection codes |
| [stage-7-profit-and-agent-loop.md](stage-7-profit-and-agent-loop.md) | Profit — seed-1 365-day result, cost/revenue balance, agent-loop viability |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v1/v2 disposition, exact symbol-level fixes |

## Severity legend

- **Critical** — the persona's headline strategy cannot work at all in a scored season.
- **High** — a core advertised mechanic pays nothing, cannot fire, silently misleads the agent, or leaves the loop unprofitable.
- **Medium** — the mechanic works but timing, observability, schema, or evidence friction makes optimal play require out-of-band knowledge.
- **Low** — bookkeeping/dead-code hygiene with limited in-season impact.
