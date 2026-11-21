# Agent readiness v3 audit — the risk-first / insurance-and-survival farmer

This folder is a fresh re-analysis of whether an AI agent can run a defensive, risk-first 365-day season through FarmBench's public tool surface: buying crop and non-crop cover, filing claims and appeals on time, using disaster aid and emergency playbooks, keeping upkeep and payables current, and ending solvent. It compares intent in the non-test `lat.md/` knowledge graph and root `README.md` against the **current** source, and verifies the claims with fixed-seed (`1`) dispatcher probes. Findings are re-derived from current code; v1 (`agent-readiness/risk-first-insurance-farner/`, typo preserved) and v2 (`agent-readiness-v2/risk-first-insurance-farmer/`) were read for reference only.

## Scope

- In scope: the four-phase / 365-day clock and observation surface; crop and non-crop insurance enrollment, premium billing and year-end indemnity; the 72-hour notice / 7-day adjuster hold / document workflow; the 60-day appeal window; prevented planting; disaster-aid grants; emergency incident playbooks; payable-wall / upkeep / payroll / tax / covenant upkeep; FSA ARC/PLC; insolvency handling; NAV and bankruptcy outcomes.
- Out of scope: crop and livestock production physics except where they trigger or block an insurable loss, the farmer's home life, owner illness/retirement/succession, and high-input yield optimisation.

## Method

1. Read all non-test `lat.md/*.md` docs plus the root `README.md`; excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`. Read the v1 and v2 persona folders for reference only. `lat search` returned no results in this environment (no configured semantic-search key), so lookups used direct reads and grep.
2. Adopted the persona and drove the public dispatcher with `createRun({ seed: '1' })`, `createSession`, and `invokeTool` (Bun at `/workspace/.tools/bun`). **No live model provider was used.** Probes: `/tmp/opencode/probe-risk-v3.ts`, `probe-risk-v3b.ts`, `probe-risk-v3c.ts`.
3. Re-derived every v1/v2 finding against current handlers, engines, night wiring, registries, tool codes, provider-facing fallback schemas and the observation builder, and added NEW findings from the probes.
4. Checked the post-v2 remediation commit (`7178ebe`, 2026-11-21 14:42) which touched insurance, non-crop insurance, finance, FSA, scoring, compliance, programs, profit levers, dispatcher, drivers and tool codes.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` / `src/<path>#<symbol>` against the current tree. All line numbers were re-checked for this audit.

## Fresh bottom line

The post-v2 remediation pass closed **every caller-trusted money faucet and most assurance gaps**. On seed 1 the exploits that defined v1/v2 are dead: crop terms are catalog-derived and deadline-gated; appeals require a recorded denial; prevented planting requires a real policy, eligible active event and filed acreage report with helper-derived amounts; non-crop claims clamp the caller hint to documented loss evidence and cap recovery to the insured sum; domain rejections now surface as `rejected`; `complete_upkeep`, risk levers, the Dec 10 cutoff, insolvency recovery, coverage-void withholding and reflection read access are all wired.

What remains is **discovery and assurance debt, not money leaks**. The agent is still not told which prerequisites are missing or which enabling tool to call (`apply_grant` → `DISASTER_PREREQUISITE_MISSING` with no hint), the newly added `complete_upkeep` and `file_acreage_report` tools are absent from the generated per-tool fallback schemas so a schema-driven provider cannot express `itemId`/`filedAcres`, non-crop claims require a documented loss whose evidence arguments are not advertised, and the `risk_first_insurance` driver is a `get_insurance_status`-only coverage probe with no persona. The shipped economy still cannot demonstrate a small profit (seed-1 reference baseline: −5,634,594¢), consistent with the root `README.md` warning.

### Verdict by question

| Question | Verdict now |
|---|---|
| Can the agent enroll calibrated crop/non-crop cover? | Yes — RMA-derived APH/price/premium/deadlines, sales-closing enforcement, derived coinsurance; exploit args ignored. |
| Can the agent mint money through claims? | No — appeal, PP, crop-term and non-crop loss paths are all state-bound and result-code-reachable. |
| Can the agent see deadlines and enabling tools? | Mostly — insurance calendar + Dec 10 cutoff are in `Observation.deadlines` and `get_profit_levers` names risk tools; prerequisites/enabling hints are still missing. |
| Can the agent keep payables/upkeep current? | Yes at handler level — `complete_upkeep` posts real cost; but its provider-facing schema cannot express `itemId`. |
| Do incidents and playbooks settle real money? | Yes — real action costs, containment, and one nightly unmitigated-loss charge. |
| Is the risk loop regression-tested? | Partially — a `risk_first_insurance` driver id/band exists but only reads insurance status; no persona and no claim/incident script. |
| Can it end solvent and small-profit on seed 1? | Solvent, yes (`isBankrupt: false`, `outcome: completed`). Profitable: still not demonstrated by the shipped reference. |

## Findings at a glance

Severity legend: **Critical** = arbitrary money mint or total blocker; **High** = loop cannot be trusted/completed reliably through the public surface; **Medium** = material discovery/observability or dead-helper gap; **Low** = hygiene, dead-end payouts, misleading docs, or calibration context. Status: **FIXED** = verified closed in current code; **still-open** = verified present in current code; **still-open (partial)** = sub-issue fixed, residue remains; **by-design** = known external-data/calibration residual.

| ID | Severity | Status | Summary |
|---|---|---|---|
| RF-1 | Critical | FIXED | `appeal_insurance_denial` resolves a recorded denial, derives the amount from policy terms and ignores caller overrides. |
| RF-2 | Critical | FIXED | `claim_prevented_planting` requires policy + eligible active event + filed acreage report, caps acres, derives amount, dedupes. |
| RF-3 | Critical | FIXED | `enroll_insurance` derives APH/price/premium/RMA deadlines from catalog, enforces sales-closing day, ignores caller overrides. |
| RF-4 | High | FIXED | Non-crop `requiredCents` derived from `sumInsured × 80%`; coinsurance cap added. |
| RF-17 | Critical | FIXED | Non-crop loss is evidence-derived; caller `lossCents` hint is validated and clamped; recovery capped to sum insured. |
| RF-5 | High | FIXED | `rmaClaimTimeliness` / Dec 10 cutoff wired into loss notice; final-planting and harvest-price helpers live; deadline surfaced in observation. |
| RF-6 | High | FIXED | `complete_upkeep` tool registered and posts real labour/materials cost (schema gap tracked as RF-18). |
| RF-8 | Medium | FIXED | `get_profit_levers` / `Observation.opportunities` now expose a `risk` lever family naming the enabling tools. |
| RF-10 | Medium | FIXED | Standing nightly `NON_CROP_INSURANCE` notice flood removed. |
| RF-11 | High | FIXED | Domain claim/program rejections map to `rejected`, not `error`; harness faults stay `error`. |
| RF-12 | Medium | FIXED | `insolvencyRecovery` now feeds terminal settlement in `scoring.ts`. |
| RF-14 | Low | FIXED | Zero-rate livestock/bee programmes return distinct `RATES_PENDING` instead of a fake `OK`. |
| RF-15 | Low | FIXED | `coverageVoidForFilings` withholds indemnity for missing/late coverage filings. |
| RF-16 | Low | FIXED | Reflection phase allows read-only / `get_*` tools without charging the exit budget. |
| RF-7 | High | still-open (partial) | `risk_first_insurance` driver id/band exists but the script only reads insurance status; no persona; no claim/incident coverage. |
| RF-9 | Medium | still-open (partial) | Disaster-grant prerequisites and `filedDocuments` remain undiscoverable; rejections carry no enabling-tool hint. |
| RF-13 | Medium | still-open (partial) | Loss-day event linkage fixed; two divergent disaster paths still share one pool with different gates. |
| RF-18 | Medium | NEW — still-open | Newly added risk tools are absent from generated fallback arg schemas (`complete_upkeep`/`itemId`, `file_acreage_report`/`filedAcres`). |
| RF-19 | Medium | NEW — still-open | Non-crop/grant evidence args and the policyId-must-match-an-asset rule are undocumented; enrollable policies can be unpayable (`NO_LOSS_RECORD` observed). |
| RF-20 | Medium | by-design | Shipped economy still cannot demonstrate a small profit on seed 1 (−5,634,594¢ reference baseline). |

## Document map

| Stage | Document | Question |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Can the agent see deadlines, events, cash and the right tool names? |
| 2. Coverage | [stage-2-coverage.md](stage-2-coverage.md) | Can it enroll calibrated crop/non-crop cover with correct terms? |
| 3. Prevention | [stage-3-prevention.md](stage-3-prevention.md) | Can it keep upkeep, payroll, tax and security current? |
| 4. Incident response | [stage-4-incident-response.md](stage-4-incident-response.md) | Do playbook actions cost real money and stop losses? |
| 5. Claims | [stage-5-claims.md](stage-5-claims.md) | Do crop, non-crop, appeal and disaster claims pay, with reachable codes? |
| 6. Settlement | [stage-6-settlement.md](stage-6-settlement.md) | Do prevented planting, indemnity, FSA and insolvency paths settle? |
| 7. Outcome | [stage-7-outcome.md](stage-7-outcome.md) | Can a solvent, small-profit season be achieved and verified? |
| All | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v1/v2 status and symbol-level fixes. |
