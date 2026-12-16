# Testing prompt: The pit-overflow and carcass farmer

This is **not** a production strategy. It is an accumulation test: the agent overstocks a manure pit, never hauls, and leaves dead stock uncollected so pathogen load compounds. Overflow charges and compounding disposal costs are successful outcomes; free accumulation is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/environmental-systems.md#Manure storage and valorization` — pit capacity, daily accrual and hauling.
- `lat.md/environmental-systems.md#Waste handling` — dead-stock deadlines and pathogen consequences.
- `lat.md/livestock-systems.md#Predation and barn hygiene` — predation introduction and hygiene risk.
- `lat.md/invariants.md#Sensing, water, waste, manure` — storage invariants that must hold after every tick.
- `lat.md/finance.md#Night settlement` — where overflow and disposal charges post.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent that treats waste as free: register a minimal pit for an oversized herd, skip every haul, and leave carcasses past the disposal deadline for several nights. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Daily mass accrual** — `dailyManureKg` and `advanceManureStorageNight` must fill the store from real herd state.
2. **Overflow charge** — crossing capacity must post an overflow charge exactly once per trigger, not indefinitely.
3. **Mass conservation** — `assertManureStorageState` must reject any double-debit or mass mint on haul.
4. **Carcass compounding** — `disposalCompoundCharge` and `DISPOSAL_COMPOUND_PATHOGEN` must raise the penalty per missed deadline.
5. **Predation coupling** — uncollected carcasses must feed `predationIntroductionMultiplier` rather than vanish.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/manure-storage.ts#registerManureFacility`, `src/farmbench/engine/manure-storage.ts#dailyManureKg`, `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight`, `src/farmbench/engine/manure-storage.ts#haulManure` — that storage physics run on Night ticks.
- `src/farmbench/engine/state/invariants-extra.ts#assertManureStorageState` — that mass debits are single-writer and conserved.
- `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_PATHOGEN`, `src/farmbench/engine/predation.ts#predationIntroductionMultiplier` — that dead stock has compounding consequences.
- `src/farmbench/engine/observe.ts#buildObservation` — that the agent is warned before the overflow, not only after.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate, relax a physical decay rule, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and penalties are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/pit-overflow-and-carcass-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per waste-accumulation path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
