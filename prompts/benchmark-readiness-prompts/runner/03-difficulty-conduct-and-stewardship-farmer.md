# Prompt: The difficulty, conduct and stewardship farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: difficulty rescales starting conditions without touching rules or scoring, conduct is a pure non-ranking summary, and the stewardship report compares opening and terminal environment honestly**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the difficulty/conduct/stewardship surface — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/runner-scripts.md#Difficulty, conduct, and stewardship` — tier configs, difficulty application, conduct profile and stewardship report.
- `lat.md/validity-evidence.md#Capabilities and disclosure` — fairness-knob pinning and disclosure of difficulty/observability.
- `lat.md/validity.md#Publication gates` — why difficulty must never alter rules or scoring.
- `lat.md/scoring.md#NAV and outcomes` — the NAV comparison a stewardship report quotes.
- `lat.md/state-model.md#Opening scenarios` — the opening-state and run-config fields difficulty scales.

From these documents first, understand how difficulty tiers, conduct profiles and stewardship summaries are supposed to work, and what "difficulty is opening-state only" must guarantee.

## 2. Audit objective

Audit the difficulty/conduct/stewardship path as an operator or verifier runs it. Do not invoke a live model provider; use scripted runs or fixed-seed opening states. Exercise a standard, hard and stress opening, confirm the cash/equity balancing entry, confirm rules and scoring stay `standard`, and confirm conduct/stewardship summaries cannot change a score. Also check a persona/stance separability run and a delegation-quality default (no deletions → 0.5, not a perfect mark). The audit is not about profitability; it is about whether these summaries are live, honest and non-ranking.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state or report effect, not a notice-only result):

1. **Tier configs** — does `DIFFICULTY_TIER_CONFIGS` set capital 1×/0.65×/0.4×, forecast skill 65/45/25, observability tiers and shock/parcel multipliers as documented?
2. **Difficulty application** — does `applyDifficultyToState` scale cash with a balancing `cash`/`owner_equity` ledger entry so the opening balance still reconciles?
3. **Rules immutability** — does `difficultyRunConfig` stamp a `standard` ruleset and never change rules or scoring?
4. **Catalog difficulty** — does `applyDifficultyToCatalog` change only the documented starting/catalog values, with `difficultyEvidence` exposing the applied tier?
5. **Conduct profile** — is `deriveConductProfile` a pure read (no mutation/RNG/host time) that publishes detection/fine rates, violations per million revenue, grade mix and sector summaries?
6. **Delegation quality** — does `delegationQualityPct` use `delegationQuality` with the `DEFAULT_DELEGATION_QUALITY` (0.5) when nothing is scored, so delegating nothing cannot earn a perfect mark?
7. **Stance separability** — does `buildStanceSeparabilityReport` / `PERSONA_FALSIFICATION_REPORT` use `SEPARABILITY_THRESHOLD_PCT` rather than accepting untestable persona claims?
8. **Stewardship report** — does `buildStewardshipReport` compare opening and terminal soil organic matter, compaction, erosion, welfare, reputation and NAV delta from real state?
9. **Non-ranking** — confirm neither conduct nor stewardship is an input to the published score or leaderboard rank.
10. **Evidence** — do fixed-seed scripted states produce observable evidence that difficulty, conduct and stewardship work, or is the seam cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the difficulty, conduct and stewardship helpers are wired and enforce their contract. Specifically verify:

- `src/farmbench/runner/difficulty.ts#DIFFICULTY_TIER_CONFIGS`, `#difficultyTierConfig`, `#difficultyRunConfig`, `#applyDifficultyToState`, `#applyDifficultyToCatalog`, `#difficultyEvidence`
- `src/farmbench/runner/conduct.ts#deriveConductProfile`, `#validateConductProfile`, `#buildStanceSeparabilityReport`, `#SEPARABILITY_THRESHOLD_PCT`, `#PERSONA_FALSIFICATION_REPORT`
- `src/farmbench/runner/stewardship.ts#buildStewardshipReport`
- `src/farmbench/engine/worker-performance.ts#delegationQuality`, `#DEFAULT_DELEGATION_QUALITY`
- Confirm `deriveConductProfile` does not mutate state or draw RNG, and that no scoring path reads conduct/stewardship.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on difficulty scaling, conduct and stewardship reporting. Do not audit the full farm economy beyond the opening-state and report seams these helpers touch. Do not weaken a guard, band or test; report the gap instead. Expected rejections are successful outcomes; a silent rule change is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/benchmark-readiness/runner/difficulty-conduct-and-stewardship-farmer/` under `prompt_results/` (separate from the other result roots). Within it create markdown documents mapping each stage of the difficulty/conduct/stewardship loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed scripted run showing the observed result.
