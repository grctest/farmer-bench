# Stage 2 — Deadstock clock

The deadstock deadline needs to be a live, enforceable value the agent can act on. It is: `deadStockDeadlineHours` (`src/farmbench/engine/waste-system.ts:144-154`) computes a 24–72 h window, and — contrary to the prompt's suspected dead/advisory seam — it has **live production callers** in `src/farmbench/engine/livestock-husbandry.ts` that gate real penalties. The gap is that every caller hardcodes severity `0.5` (48 h), the deadline is never published to the agent, and there is no enforcement path in the default `standard` ruleset beyond an agent-initiated dispose call.

## What works

- `deadStockDeadlineHours(conditionSeverity)` returns `Math.round(24 + 48*severity)` hours, rejecting out-of-range severity (`waste-system.ts:144-154`, constants `DEAD_STOCK_DEADLINE_MIN_HOURS=24`/`MAX_HOURS=72` at `:31-33`). `deadStockCompliance` returns `hoursElapsed <= deadline` (`:157-165`). [[lat.md/environmental-systems#Waste handling]]
- Live caller 1: `disposalClock` (`livestock-husbandry.ts:962-1006`) converts death/dispose ordinals to hours and calls `deadStockCompliance(0.5, hoursElapsed)` at `:992`, returning `DISPOSAL_LATE` with `LATE_DISPOSAL_FINE_CENTS = 15_000` (`:955`) when overdue. Its live caller is the `husbandry_task task=dispose` handler (`src/farmbench/tools/registry/animal-care.ts:336-429`), which turns that code into a **real ledger debit and health loss** (see Stage 3).
- Live caller 2: `staleDisposalClock` (`livestock-husbandry.ts:1037-1064`) calls `deadStockCompliance(0.5, hoursElapsed)` at `:1055` and `DISPOSAL_COMPOUND_DEADLINE_DAYS = deadStockDeadlineHours(0.5)/24` at `:1027`, feeding `advanceDisposalCompounding` (`:1099-1193`).
- Live caller 3 (transitive): `advanceDisposalCompounding` is wired into the Finance Night close through `lifecycle-night.ts:11,41`, which is part of the canonical night system set. [[lat.md/simulation#Tick ordering]]
- The helpers are also re-exported on the public engine surface (`src/farmbench/public/engine.ts:446-447`, `public/engine-operations.ts:239-240`) for tool/provider reachability.

## What is broken or missing for an AI agent

- **Hardcoded midpoint severity.** All three live callers pass `0.5`, so the published 24–72 h band collapses to a single 48 h deadline. The `conditionSeverity` input that would make the deadline "severity-scaled" as [[lat.md/environmental-systems#Waste handling]] describes is never derived from any state (no caller computes a carcass-condition value).
- **The deadline is not observable.** `namedDeadlines` (`observe.ts:2446-2690`) has no disposal entry and `HerdObservation` has no deadline field (Stage 1). The agent cannot "act on" a number it never sees; `get_observation.deadlines` and alerts omit it.
- **Standard-ruleset enforcement is deferred to the agent.** `advanceDisposalCompounding` returns early when `rulesetId !== 'realism_v1'` (`livestock-husbandry.ts:1104-1106`), so in the default `standard` ruleset no nightly charge accrues while a carcass sits past 48 h — only the voluntary `husbandry_task dispose` call can trigger the 15,000c fine. An agent that ignores disposal never pays a time-based cost in the default ruleset.
- Death movements are conditional (`livestock-tick.ts:1076-1077`), so in a standard run without a care ledger the clock has no recorded death to key off.
- The pure helpers are unit-tested only for their math (`tests/unit/engine/waste-ancillary-income.test.ts:65-69`), not for the deadline reaching an observation or a work order.

## How to fix

1. Derive `conditionSeverity` from herd state at the call sites (e.g. recent disease/health) instead of hardcoding `0.5`, or rename the constant to `DISPOSAL_MIDPOINT_SEVERITY` and document that only the midpoint is enforced.
2. Publish the computed deadline as a `DeadlineObservation` with `enablingTool: 'husbandry_task'` (Stage 1 fix 2) so the agent can act on it.
3. Decide product-wise whether `standard` should accrue a bounded late-disposal charge; if so, remove the realism-v1 early return (`livestock-husbandry.ts:1104-1106`) with a documented byte-identical carve-out test, otherwise document that standard enforcement is the voluntary dispose fine only.
4. Add a seeded assertion that a death on day D produces an observable deadline at D+2 days and a `DISPOSAL_LATE` result when disposed on D+3.

## Evidence

Source-verified: `waste-system.ts:31-33,144-165`; `livestock-husbandry.ts:955,962-1006,1027,1037-1064,1099-1106,1193`; `animal-care.ts:336-429,410-416`; `lifecycle-night.ts:11,41`; `public/engine.ts:446-447`; `observe.ts:2446-2690,268-292`; `livestock-tick.ts:1076-1077`; `tests/unit/engine/waste-ancillary-income.test.ts:65-69`. Wiki links: [[lat.md/environmental-systems#Waste handling]], [[lat.md/simulation#Tick ordering]]. No runtime probe of the deadline path was made; the single `--seed 1` probe was a scripted year and does not exercise disposal.
