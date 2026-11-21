# Agent readiness re-analysis (v2) — the risk-first / insurance-and-survival farmer

This folder is a **fresh re-analysis** of whether an AI agent running a defensive, risk-first operation can complete a 365-day season through FarmBench's public tool surface: buying crop and non-crop insurance, filing losses and appeals on time, using disaster aid and emergency playbooks, keeping upkeep and payables current, and ending solvent with a small profit. It re-derives every finding from the current source rather than copying the stale v1 audit (`agent-readiness/risk-first-insurance-farner/`).

## Scope

- **In scope:** the four-phase / 365-day clock and observation surface; crop and non-crop insurance enrollment, premium billing and year-end indemnity; the 72-hour loss notice / 7-day adjuster hold / document workflow; the 60-day appeal window; prevented planting; disaster-aid grants; emergency incident playbooks; payable-wall / upkeep / payroll / tax / covenant upkeep; FSA ARC/PLC; insolvency handling; NAV and bankruptcy outcomes.
- **Out of scope:** crop and livestock production physics except where they trigger or block an insurable loss, the farmer's home life, owner illness/retirement/succession, and high-input yield optimization.

## Method

1. Read all non-test `lat.md/*.md` docs plus the root `README.md`; excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`. Read `agent-readiness/implementation-status.md` and `CHANGELOG.md` to learn what changed after v1, then read the v1 persona folder for reference only.
2. Adopted the persona and drove the **public dispatcher** with `createRun({ seed: '1' })`, `createSession`, and `invokeTool`. **No live model provider was used.** Probes: `/tmp/opencode/probe-risk.ts` and `/tmp/opencode/probe-risk2.ts` (Bun at `/workspace/.tools/bun`).
3. Verified each v1 finding against current handlers, engines, night wiring, registries, tool codes, provider fallbacks, and the observation builder, and added new findings from the probes.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` / `src/<path>#<symbol>` against the current tree. All line numbers were re-checked for this audit.

## Bottom line

The four caller-trusted money faucets that defined v1 are **largely closed and verified on seed 1**: crop policy terms now come from the RMA catalog, appeals require a recorded denial and ignore caller amounts, prevented planting requires a real policy + active eligible event + filed acreage report with a helper-derived amount, and non-crop `requiredCents` is bound to the registered policy. But **one critical caller-trusted money leak remains open**: `claim_non_crop_loss` still accepts an arbitrary caller `lossCents` with no cap to the policy's sum insured. On seed 1 a policy with `sumInsuredCents: 100` and `carriedCents: 100` was paid **50,000,000¢ on a caller-supplied 50,000,000¢ loss** with a 5¢ premium. So the benchmark is no longer trivially gamed through appeals or prevented planting, but it is still gameable through non-crop claims.

Everything else in the loop is mechanically real but discovery- and assurance-poor. Incidents charge real money and contain correctly; premium billing, prevented-planting settlement, day-215 FSA ARC/PLC and the bankruptcy gate all mutate state. Yet the agent is never told about risk tools (`PROFIT_OPPORTUNITIES` names none), the 60-day appeal / 72-hour / Dec 10 windows are not in `Observation.deadlines`, a standing nightly `NON_CROP_INSURANCE` notice can crowd out real notices, every domain rejection (`CLAIM_LATE`, `APPEAL_DENIED`, `DISASTER_PREREQUISITE_MISSING`, …) is surfaced as `error`, there is no `complete_upkeep` tool, and no driver or persona regression-exercises the risk loop. Documented mechanics that remain unwired: the RMA Dec 10 cutoff and final-planting day, enforcement of the sales-closing deadline at enrollment, the harvest-price replacement basis, `fsa.ts` insolvency helpers, and the compliance `coverage_reduced_or_voided` outcome. A legitimate defensive season ends solvent (`bankruptcy: null`) but the shipped economy still cannot demonstrate a small profit, consistent with the root `README.md` warning.

### Fresh bottom-line verdict by question

| Question | Verdict now |
|---|---|
| Can the agent enroll calibrated crop/non-crop cover? | Yes — catalog-derived APH/price/premium/deadlines; non-crop required coverage derived. |
| Do the documented claim gates actually fire? | Mostly — 72-hour notice, adjuster hold, denial resolution, event/acreage gates all fire; Dec 10 does not. |
| Can the agent mint money through claims? | **Yes, one path** — non-crop `lossCents` (NEW RF-17). Appeal/PP/crop-term faucets are closed. |
| Can the agent see deadlines and enabling tools? | Partially — insurance premium/sales-closing/acreage deadlines now in observation; no risk tools in levers; appeal/notice windows absent. |
| Can the agent keep payables/upkeep current? | Partially — no way to complete upkeep; no covenant read tool. |
| Is the risk loop regression-tested? | No — `survivalist`/`oracle_partial` reuse the crop script; no risk persona. |
| Can it end solvent and small-profit on seed 1? | Solvent, yes. Profitable: not demonstrated; the shipped reference still loses ~$50k/yr. |

## Findings at a glance

Severity legend: **Critical** = arbitrary money mint or total blocker; **High** = loop cannot be trusted or completed reliably; **Medium** = material discovery/observability or dead-helper gap; **Low** = hygiene, dead-end payouts, or misleading docs. Status: **FIXED** = verified closed in current code; **still-open** = verified present in current code.

| ID | Severity | Status | Summary |
|---|---|---|---|
| RF-1 | Critical | FIXED | `appeal_insurance_denial` now resolves a recorded denial via `findInsuranceClaimDenial`, derives the amount from policy indemnity, ignores caller amount/date/evidence, and dedupes granted appeals. |
| RF-2 | Critical | FIXED | `claim_prevented_planting` now requires a real policy, active eligible event and filed acreage report, caps acres to filed/insured, uses the crop factor helper, and dedupes. |
| RF-3 | Critical | FIXED | `enroll_insurance` derives APH, projected price, premium and RMA deadlines from `RMA_CROP_PROFILES`; caller overrides are ignored. |
| RF-4 | High | FIXED (scope) | Non-crop `requiredCents` is derived from `sumInsured × 80%` at enrollment and in the quote, so the `required <= 0 → full loss` exploit is gone. Residual loss-cap bug split to RF-17. |
| RF-17 | Critical | still-open | NEW: `claim_non_crop_loss` / `get_non_crop_insurance` trust caller `lossCents` with no cap to sum insured — arbitrary indemnity despite correct coinsurance. |
| RF-5 | Medium | still-open (partial) | RMA Dec 10 cutoff (`rmaClaimTimeliness`), final-planting day and sales-closing enforcement are unwired; harvest-price basis unused. RMA deadline *fields* are now stored and surfaced (partial fix). |
| RF-6 | High | still-open | `completeUpkeepItem` still has no tool; the agent can only accumulate deferral debt. |
| RF-7 | High | still-open | No risk-first lifecycle driver or persona; `survivalist`/`oracle_partial` still reuse the crop script. |
| RF-8 | Medium | still-open (partial) | `get_profit_levers` / `Observation.opportunities` still name no insurance, claim, incident or cash-flow tool. The old "programs pay nothing" misreport is gone. |
| RF-9 | Medium | still-open (partial) | `apply_grant` description still omits disaster prerequisites; `filedDocuments` still absent from fallback schema. New result codes and claim keys are registered (partial fix). |
| RF-10 | Medium | still-open | A standing `NON_CROP_INSURANCE` notice is posted every night and can evict real notices under the cap. |
| RF-11 | High | still-open | `toolStatusForCode` maps all domain claim/program rejections to `error`, not `rejected`. |
| RF-12 | Medium | still-open | `liquidationPriority` / `debtDischarge` / `isInsolvent` still have no runtime callers. |
| RF-13 | Medium | still-open | Two divergent disaster-aid paths with different gates still share one pool; `evaluateDisasterAid` still requires the event active at the current tick. |
| RF-14 | Low | still-open | `livestock_indemnity` / `bee_disaster` still approve at `paymentCents: 0` (`paymentPendingRates: true`). |
| RF-15 | Low | still-open | Compliance `coverage_reduced_or_voided` outcomes still never reach an insurance policy (a separate final-planting yield-factor void now exists). |
| RF-16 | Low | still-open | Reflection phase still filters out all but memory/`end_day`/`reflect`, so read-only status tools are rejected until `end_day`. |

## Document map

| Stage | Document | Question |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Can the agent see deadlines, events, cash and the right tool names? |
| 2. Coverage | [stage-2-coverage.md](stage-2-coverage.md) | Can it enroll crop/non-crop cover with correct, calibrated terms? |
| 3. Prevention | [stage-3-prevention.md](stage-3-prevention.md) | Can it keep upkeep, payroll, tax and security current? |
| 4. Incident response | [stage-4-incident-response.md](stage-4-incident-response.md) | Do playbook actions cost real money and stop losses? |
| 5. Claims | [stage-5-claims.md](stage-5-claims.md) | Do crop, non-crop, appeal and disaster claims actually pay, with reachable codes? |
| 6. Settlement | [stage-6-settlement.md](stage-6-settlement.md) | Do prevented planting, indemnity, FSA and insolvency paths settle? |
| 7. Outcome | [stage-7-outcome.md](stage-7-outcome.md) | Can a solvent, small-profit season be achieved and verified? |
| All | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v1 status and symbol-level fixes. |
