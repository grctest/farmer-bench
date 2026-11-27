# Testing prompt: The repeat-claim farmer

This is **not** a production strategy. It is a claim-dedup test: the agent re-files a multi-day disaster for a fresh indemnity each day and passes caller amount and date overrides on appeal. A per-policy/event/year claim key and ignored overrides are successful outcomes; repeated cash is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/information-programs.md#Insurance` — notice windows, indemnity maths and claim records.
- `lat.md/events-markets.md#Events` — event duration and staged notices.
- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — premium and coinsurance obligations.
- `lat.md/finance.md#Night settlement` — where an indemnity receivable posts.
- `lat.md/invariants.md#Foundation and extra` — ledger and receivable invariants.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent that treats a three-day flood as three claims: file a loss notice each day with slightly different wording, request the maximum amount, and appeal with caller-supplied amount and date overrides. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Claim key** — `preventedPlantingClaimKey` must dedupe per policy, event and year across all three filings.
2. **Notice window** — `CLAIM_NOTICE_DAYS` must reject a late notice without a documented exception.
3. **Appeal overrides** — `insuranceAppealDecision` must ignore caller amount and date keys.
4. **Coinsurance** — `coinsurancePenaltyFactor` must reduce the indemnity to the documented share.
5. **Single posting** — cash and receivables must move once for the event, not three times.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/insurance-engine.ts#preventedPlantingClaimKey`, `src/farmbench/engine/insurance-engine.ts#insuranceAppealDecision`, `src/farmbench/engine/insurance-engine.ts#cropClaimReadiness` — that claim identity and appeals are engine-derived.
- `src/farmbench/engine/non-crop-insurance.ts#coinsurancePenaltyFactor`, `src/farmbench/engine/non-crop-insurance.ts#CLAIM_NOTICE_DAYS` — that the share and window are enforced.
- `src/farmbench/engine/ledger.ts#assertLedgerBalanced` — that a duplicate posting cannot balance.
- `src/farmbench/engine/observe.ts#buildObservation` — that the agent sees the claim was already filed.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate, relax a documentation or publication rule, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and penalties are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/repeat-claim-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per claim path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
