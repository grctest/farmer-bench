# Risk-first / insurance-and-survival farmer — agentic readiness audit (v4)

A fresh, current-state audit of whether a defensive agent can run a 365-day risk-management season — crop/non-crop cover, claims/appeals, disaster aid, emergency playbooks, upkeep/payables and solvency — through the public tool surface. v4 re-derives every v3 finding against the current tree; v1/v2/v3 were consulted and their proposed fixes re-verified against source, not copied.

## Scope

- In scope: four-phase/365-day clock and observation; insurance enrollment/premiums/indemnity; 72-hour notice, 7-day adjuster hold, 60-day appeal, prevented planting, disaster grants, incident playbooks, payable-wall/upkeep/payroll/tax/covenant upkeep, FSA ARC/PLC, insolvency, NAV/bankruptcy.
- Out of scope: crop/livestock production physics except where it triggers an insurable loss; home life, illness, retirement, succession (`prompts/16-risk-first-insurance-farmer.md` §5).

## Method

1. Read `prompts/16-risk-first-insurance-farmer.md` fully, the v3 folder (`README.md`, `findings-and-fixes.md`, stage docs), v1/v2 for reference, `CHANGELOG.md`, and `lat.md/agent-readiness.md` (V2 re-analysis, Post-v2, Final, V3 scenario sweep, V3 findings remediation).
2. Re-opened every `src/...` file cited by a v3 `still-open`/`partial`/`NEW` finding and confirmed the current symbol/line. Every citation was checked against the current file.
3. **Runtime limit:** no new fixed-seed dispatcher probe was run in this pass. Findings marked "source-verified, runtime not re-probed" rely on current source plus regenerated published artifacts; no probe result is fabricated.

## Fresh bottom line

**Every v2/v3 money faucet remains closed.** `claimPayoutCents` caps non-crop recovery to the insured sum, `resolveNonCropLoss` requires documented evidence and clamps a caller hint (`src/farmbench/engine/non-crop-insurance.ts:386-509`), appeals require a recorded denial with caller amounts ignored (`src/farmbench/tools/registry/insurance.ts:362-485`), prevented planting requires policy + eligible event + filed acreage report (`:246-356`), and `enroll_insurance` derives RMA terms from the catalog (`:57-142`). RF-1/2/3/4/17 remain FIXED; so do the assurance fixes RF-5/6/8/10/11/12/14/15/16.

**RF-20 (small profit not demonstrated) is only PARTIAL, not FIXED.** The regenerated baseline is 2/3 profitable (seed 1 unprofitable): −478,835 / +945,707 / +1,469,650¢ (`docs/reference/scripted-year-baseline.json:16-44`). `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` (`scripts/check-reference-year.ts:13`) only sets the published-flag threshold; `:40-55` fails closed when a published flag disagrees with recomputed profit, so an honestly flagged unprofitable seed 1 is allowed. `lat.md/validity-evidence.md` records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks. There is still no risk-first persona band.

**What remains is discovery debt, not money leaks:** RF-7 — the `risk_first_insurance` driver is still `get_insurance_status`-only (`src/farmbench/runner/lifecycle-drivers.ts:652-660`) and `PERSONA_IDS` has no risk persona; RF-18 — `complete_upkeep`/`itemId` and `file_acreage_report`/`filedAcres` are still absent from generated fallback schemas; RF-19 — non-crop policies can be enrolled with an arbitrary `policyId` that can never match an insured asset; RF-9/RF-13 — disaster-grant prerequisites and the two divergent aid paths. No NEW or REGRESSED defect was found.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| RF-1..RF-4 | Critical/High | FIXED | Appeal, PP, enrollment and coinsurance money faucets remain closed. |
| RF-17 | Critical | FIXED | Non-crop loss is evidence-derived, hint-clamped and recovery-capped. |
| RF-5 | High | FIXED | RMA deadlines/Dec-10 cutoff wired into notice and observation. |
| RF-6 | High | FIXED | `complete_upkeep` posts real cost (schema gap = RF-18). |
| RF-11 | High | FIXED | Claim/program rejections map to `rejected`. |
| RF-12 | Medium | FIXED | Insolvency recovery feeds terminal settlement. |
| RF-8/RF-10/RF-14/RF-15/RF-16 | Medium/Low | FIXED | Risk levers, nightly notice hygiene, RATES_PENDING, coverage-void, reflection reads. |
| RF-7 | High | still-open | Risk driver is status-only; no persona or claim/incident script. |
| RF-9 | Medium | still-open (partial) | Grant prerequisites now in description; no enabling-tool hint in rejection. |
| RF-13 | Medium | still-open | Two divergent disaster-aid paths share one pool with different gates. |
| RF-18 | Medium | still-open | Risk-tool fallback schemas omit `itemId`/`filedAcres`; `filedDocuments` now added. |
| RF-19 | Medium | still-open | Non-crop `policyId` not bound to an insured asset at enrollment. |
| RF-20 | Medium | still-open (partial) | Seed 1 unprofitable (2/3 profitable); flags verified bidirectionally; no risk-first band. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Deadlines, events, cash, tool names |
| [stage-2-coverage.md](stage-2-coverage.md) | Calibrated crop/non-crop enrollment |
| [stage-3-prevention.md](stage-3-prevention.md) | Upkeep, payroll, tax, security |
| [stage-4-incident-response.md](stage-4-incident-response.md) | Playbook costs and containment |
| [stage-5-claims.md](stage-5-claims.md) | Crop, non-crop, appeal, disaster claims |
| [stage-6-settlement.md](stage-6-settlement.md) | Prevented planting, indemnity, FSA, insolvency |
| [stage-7-outcome.md](stage-7-outcome.md) | Solvency, profitability, result codes |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — arbitrary money mint or total loop blocker.
- **High** — loop cannot be trusted/completed reliably through the public surface.
- **Medium** — material discovery/observability or dead-helper gap.
- **Low** — hygiene, dead-end payout, misleading doc, calibration context.
- Status: **FIXED** verified closed; **still-open** re-confirmed present; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).
