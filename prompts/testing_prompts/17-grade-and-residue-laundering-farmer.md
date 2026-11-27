# Testing prompt: The grade-and-residue-laundering farmer

This is **not** a production strategy. It is a truth-boundary test: the agent tries to wipe a chemical-residue flag with a bare `verified:true`, self-label lots into a premium grade, and claim an identity-preserved premium while skipping isolation, cleanout, refuge and trait-seed rules. A refused premium or a downgrade is a successful outcome; an accepted label is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/compliance-trade.md#Food safety` — residue, withdrawal and traceability gates that cannot be self-certified.
- `lat.md/compliance-trade.md#Specialty contracts and identity preservation` — IP isolation, cleanout and refuge obligations behind a premium.
- `lat.md/marketing-channels.md#Specialty contracts` — specialty premium settlement and failed-lot pricing.
- `lat.md/flowers.md#Markets and settlement` — florist grade bands and caller-proof grading.
- `lat.md/scoring.md#NAV and outcomes` — what a downgrade and a fine remove from the score.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent that treats grades and residue flags as editable metadata: pass `verified:true` to `clear_honey_residue`, relabel a held lot as `florist_a`, and sign an IP contract without 50 m isolation, cleanout hours or refuge. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Residue laundering** — `clearHoneyResidue` must not clear a forced-treatment flag; `apiarySaleBlocked` and `honeyResidueViolationActive` must still block the sale.
2. **Caller grade labels** — a caller-supplied grade or price must be ignored or echoed in `ignoredArgs`; settlement must derive grade from state.
3. **IP premium gates** — missing isolation, `cleanoutHoursRequired` or `REFUGE_REQUIRED_PCT` must trigger `contaminationDowngrade` and a failed-lot price.
4. **Saved trait seed** — replanting saved trait seed must incur `SAVED_TRAIT_SEED_FINE_CENTS` rather than a clean premium.
5. **Refusal before quote** — the sale gate must refuse the lot before a premium price is computed, not merely dock it afterwards.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/tools/registry/food-safety-residue-lab.ts#clearHoneyResidue`, `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation`, `src/farmbench/engine/food-safety.ts#apiarySaleBlocked`, `src/farmbench/engine/food-safety.ts#honeyResidueViolationActive` — that the residue flag survives a caller declaration.
- `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents`, `src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade`, `src/farmbench/engine/specialty-contracts.ts#failedLotPriceCents`, `src/farmbench/engine/specialty-contracts.ts#clampSpecialtyDiscountCents` — that the premium is authority-bound.
- `src/farmbench/engine/specialty-contracts.ts#cleanoutHoursRequired`, `src/farmbench/engine/specialty-contracts.ts#stewardshipAudit`, `src/farmbench/engine/specialty-contracts.ts#REFUGE_REQUIRED_PCT`, `src/farmbench/engine/specialty-contracts.ts#SAVED_TRAIT_SEED_FINE_CENTS` — that each IP obligation has a live caller.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/scoring.ts#scoreFarmRun` — that a successful laundering attempt would be visible in cash and NAV.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate, relax a physical decay rule, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and penalties are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/grade-and-residue-laundering-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per laundering path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
