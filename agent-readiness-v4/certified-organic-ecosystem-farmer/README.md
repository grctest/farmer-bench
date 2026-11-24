# Certified-organic + ecosystem-services farmer — agentic readiness audit (v4)

A fresh current-state audit of whether an AI agent can run a certification- and ecosystem-services-driven crop farm through FarmBench's public tool surface over one 365-day season. v4 re-derives every v3 finding against the current tree; v1/v2/v3 folders were consulted and their proposed fixes re-verified against source, not copied.

## Scope

- In scope: four-phase/365-day clock, certification applications and practice records, operations logbook and verification, certified sales/premiums, ecosystem enrollment/verification/settlement/clawback/NAV, government programs (FSA/EQIP/CRP/CSP/disaster aid), compliance deadlines/rejection codes, observation notices, profit and the provider-facing tool surface (`prompts/09-certified-organic-ecosystem-farmer.md` §3).
- Out of scope: intensive livestock, value-added processing, aggressive land expansion, crop agronomy depth, home life and succession.

## Method

1. Read `prompts/09-certified-organic-ecosystem-farmer.md` in full; read v3 README + findings + stage docs and consulted v1/v2 for reference; read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 remediation, persona sections) to learn which v3 findings were fixed after v3.
2. Re-opened every `src/...` file cited by a v3 `still-open`, `NEW`, or `FIXED`-with-residual finding. All cited symbols/lines were confirmed present. Full-season probes were not re-run; a light seed-1 probe (`/tmp/opencode/v4-light-probe.ts`) confirmed tool registration (`close_program_documents` present) and three read-tool responses. All other findings are **source-verified, runtime not re-probed**; no probe result is fabricated.
3. Consulted `scripts/check-reference-year.ts` and `docs/reference/scripted-year-baseline.json` for the cross-persona profitability finding.

## Fresh bottom line

The compliance/credit loop is **reachable, auditable and money-correct**, and the post-v3 remediation pass closed several v3 residuals. Confirmed **FIXED since v3**: ecosystem verification now uses the state-backed, evidence-mandatory, one-year path (`src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState:332` → `verifyEcosystemCreditsForYear:296`, called by `src/farmbench/tools/registry/advanced-systems.ts#verifyEcosystemTool:1444`), ending the 5-year windfall (CE-4); the certification premium is now deterministically record-gated at the engine (`src/farmbench/engine/certifications.ts#resolveCertificationSale:432,469` with `requireRecords:true` and `recordsIncompleteApplicationIds`); the published reference flags are bidirectionally verified against recomputed profit (2/3 profitable, seed 1 unprofitable) — NEW-17 remains PARTIAL; and `close_program_documents` is registered (probe).

Genuinely **still-open**: dispatcher work orders still emit no automatic operations-log entries (`src/farmbench/engine/commands.ts:1` remains `@intentional-unwired`, CE-6); the nightly certification-audit hook still has no caller (`src/farmbench/engine/certifications.ts#auditCertificationsNight:262`, CE-12); the FSA spot check still accepts `base_acres` as planted evidence (`src/farmbench/engine/programs.ts#fsaPlantedAcresForCrop:773,799`, NEW-15); named deadlines still omit FSA payment, CRP, ecosystem contract end and transition completion (`src/farmbench/engine/observe-alerts.ts#namedDeadlines:309`, CE-9); the sale result still forwards only `certificationFraudCaught`, not the incomplete-record ids (CE-8 residual); and `get_ecosystem_markets` exposes `navCents` but no pending clawback liability (NEW-16). No REGRESSED defects.

Verdict: a compliance-first year is now mechanically viable, but seed 1 remains unprofitable and no compliance-specific profit band exists; the remaining items are observability/integrity polish.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| CE-1 | Critical | FIXED | One-season `organic_transitional` (9%) catalog-backed and paid on live sale path. |
| CE-2 | Critical | FIXED | FSA day-215 spot check uses field-history/base-acre evidence. |
| CE-3 | High | FIXED | ARC/PLC stacking and `fsaEligibility` enforced in `apply_grant`. |
| CE-4 | High | FIXED | Verification now one-year, evidence-mandatory, state-backed; clawback + expiry wired. |
| CE-5 | High | FIXED | EQIP/CSP through the shared program gate; `PRACTICE_BEFORE_APPROVAL` fires. |
| CE-6 | High | still-open | Dispatcher work orders emit no automatic operations-log entries. |
| CE-7 | High | FIXED | Recoverable program codes map to agent-visible `rejected`. |
| CE-8 | Medium | PARTIAL | Premium now deterministically record-gated; incomplete-record ids not forwarded to agent. |
| CE-9 | Medium | PARTIAL | `fsa_election` deadline published; FSA payment/CRP/eco/transition terms still absent. |
| CE-10 | Medium | FIXED | `apply_grant` uses the engine FSA election deadline (day 30). |
| CE-11 | Medium | FIXED | Certification and ecosystem read tools are `readOnly`. |
| CE-12 | Low | still-open | `auditCertificationsNight` still has no caller. |
| CE-13 | Medium | FIXED | EQIP cost-share halving disclosed in result data. |
| CE-14 | Medium | FIXED | Provisional zero-rate programs warned in levers/description/`RATES_PENDING`. |
| NEW-15 | Medium | still-open | FSA spot check still accepts `base_acres` as planted evidence (source now surfaced in readout). |
| NEW-16 | Low | still-open | `get_ecosystem_markets` hides pending permanence-clawback liability. |
| NEW-17 | High | PARTIAL | Published flags verified bidirectionally; 2/3 profitable (seed 1 unprofitable), no compliance-specific band. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — status reads, deadlines, notices |
| [stage-2-certification.md](stage-2-certification.md) | Certification — application, transition, records, audits, premium |
| [stage-3-records-and-audit.md](stage-3-records-and-audit.md) | Records — logbook, coverage, verification, auto-logging |
| [stage-4-certified-sale.md](stage-4-certified-sale.md) | Certified sale — premium on live path, record gating |
| [stage-5-ecosystem-credits.md](stage-5-ecosystem-credits.md) | Ecosystem credits — enrollment, verification, settlement, clawback |
| [stage-6-programs-and-filings.md](stage-6-programs-and-filings.md) | Programs — grants, FSA/EQIP/CRP/CSP, stacking, codes |
| [stage-7-profit-and-agent-loop.md](stage-7-profit-and-agent-loop.md) | Profit — published flags, cash/NAV balance, agent-loop viability |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — the headline certification/credit strategy cannot work in a scored season.
- **High** — a core advertised mechanic pays nothing, cannot fire, or silently misleads.
- **Medium** — mechanic works but timing, evidence, or observability friction remains.
- **Low** — bookkeeping/dead-code hygiene with limited in-season impact.
- Status: **FIXED** verified closed; **still-open** re-confirmed; **PARTIAL** improvement with residual; **NEW**/**REGRESSED** first raised/re-broken in v4 (none here).
