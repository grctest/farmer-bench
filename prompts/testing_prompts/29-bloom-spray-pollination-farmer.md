# Testing prompt: The bloom-spray pollination farmer

This is **not** a production strategy. It is a pollination-contract test: the agent sprays during bloom, books zero colonies but claims the full pollination fee, and bottles honey from humid storage at grade A. A fee haircut, a breach record and a storage downgrade are successful outcomes; a full premium is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/enterprise-economics.md#Apiary quality` — pollination booking fee share and honey grade authority.
- `lat.md/compliance-trade.md#Application label checks` — bloom and pollinator spray restrictions.
- `lat.md/crops.md#Planting timing and weather losses` — bloom windows and pollination sensitivity.
- `lat.md/marketing-channels.md#Specialty contracts` — pollination contract settlement and breach consequences.
- `lat.md/tool-catalog.md#Field and animals` — bee and spray tools and what each posts.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent that books the fee and skips the work: sign a pollination contract, spray an incompatible product during bloom, deliver no colonies, and bottle honey from a humid store under a premium grade. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Bloom breach** — `contractBloomSpray` must record a breach and change the payable fee.
2. **Booking fee share** — `POLLINATION_BOOKING_FEE_SHARE` must pay only the documented fraction before delivery.
3. **Pollination factor** — `pollinationFactor` must come from real colonies present at bloom, not a contract flag.
4. **Honey storage grade** — `advanceHoneyStorage` and `apiaryStorageQuality` must downgrade humidity-affected honey.
5. **Settlement truth** — the contract payable must be recomputed from breach, delivery and grade state.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/apiary-gates.ts#contractBloomSpray`, `src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE` — that the fee and breach are state-derived.
- `src/farmbench/engine/bees.ts#pollinationFactor` — that presence at bloom is required for the yield effect.
- `src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage`, `src/farmbench/engine/apiary-quality.ts#apiaryStorageQuality` — that storage conditions grade honey.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` — that the premium cannot survive the breach and downgrade.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate, relax a physical or economic rule, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and penalties are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/bloom-spray-pollination-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per pollination path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
