# Ecosystem-credit-integrity farmer - environmental readiness audit

Fresh source-only audit of FarmBench through one narrow lens: do carbon, water-quality and
biodiversity credits reflect real stewardship, and are they live and consequential for payment
and NAV, or is enrollment paper-only?

- Prompt: `prompts/environmental-prompts/55-ecosystem-credit-integrity-farmer.md`
- Target: `prompt_results/agent-environmental-readiness-v2/ecosystem-credit-integrity-farmer/`
- Persona: an AI agent playing one 365-day season on a fixed seed through public tool calls,
  enrolling land enterprises, accruing and verifying credits, and accounting for permanence
  clawbacks, expiry and NAV.
- Evidence class: source-verified. No run, dispatcher probe or live provider was executed
  (`RULES.md`; runtime behavior is **not re-probed**).

## Verdict

**Conditional.** The credit loop is wired end-to-end: a one-season enrollment tool exists, a
state-backed verify tool issues credits, both a manual settle tool and a Night auto-settlement
pay them, and verified credits enter NAV with a published forced-liquidation haircut. The
integrity edge is the weak part: a claim can still be substantiated by agent-authored free-text
operations-log entries (no completed work order, no year window, no practice area), the eligible
crop is caller-declared rather than field-derived, and measurement uncertainty is caller-chosen.
A paper-only enrollment can therefore earn and settle credits.

Severity counts (this audit): Critical 0, High 3, Medium 8, Low 4 (15 findings).

## Deliverables

| File | Stage (prompt section 3) | Coverage |
| --- | --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | 1 Orientation | status tool, credit balances, NAV treatment, observation slices |
| [stage-2-enrollment.md](stage-2-enrollment.md) | 2 Enrollment | `enroll_ecosystem_market`, `enroll_ecosystem_market_season`, eligibility and guards |
| [stage-3-accrual.md](stage-3-accrual.md) | 3 Accrual | `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR`, `ecosystemCreditUnits`, `ecosystemCreditPaymentCents` |
| [stage-4-verification.md](stage-4-verification.md) | 4 Verification | `verify_ecosystem_credits`, `verifyEcosystemCreditsForYear`, `verifyEcosystemCreditsFromState` |
| [stage-5-permanence-expiry.md](stage-5-permanence-expiry.md) | 5 Permanence and expiry | `ecosystemPermanenceClawback`, `expireEcosystemRecords`, live callers |
| [stage-6-nav.md](stage-6-nav.md) | 6 NAV | `ecosystemNavCents`, `ecosystemCreditsNavCents`, scoring buckets, haircut |
| [stage-7-profit.md](stage-7-profit.md) | 7 Profit | fixed-seed season economics, reward for stewardship vs paper claims |
| [findings-and-fixes.md](findings-and-fixes.md) | - | severity-ranked findings with exact file/symbol fixes |
| [verification.md](verification.md) | - | source spot-checks, symbol locations, what was and was not re-probed |

## Method

1. Read the non-test `lat.md` design docs and the root `README.md`, focusing on
   `marketing-channels.md` (Ecosystem markets), `environmental-systems.md`,
   `community-welfare.md`, `validity.md`, `tool-domains.md` and `tool-catalog.md`.
2. Traced every stage of the section-3 loop from public tool entry to engine helper to
   persisted state and back to a readout, using `grep`/`sed`/`read` on `src/`.
3. Separated three states per action: **exposed** (registered tool), **reachable** (phase and
   domain gates allow it), **functional** (real state mutation and settlement, not a notice or
   no-op). An uncalled helper or an observation-only field is reported as advisory.
4. Cross-checked the prompt's "Current implementation notes" claims against source instead of
   trusting them.

## Shared context

The same engine surface is reused across the environmental-readiness prompt batch; where a
stage here is thin, the depth lives in the cited `lat.md` sections and the source symbols
listed in each document. The production environment runs `realism_v1` only, so all statements
assume 1 m grid, zones enabled, individual livestock detail and a 365-day crop year
(1,460 ticks).

## Caveats

- No numeric profit claim is made: that needs a fixed-seed run, which this audit is forbidden
  to execute. Stage 7 reasons from source-visible gates and prices only.
- Absolute line numbers can drift; every finding cites a symbol name so it stays locatable.
