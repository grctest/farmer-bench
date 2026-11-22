# Mineral-and-Copper-Safety Farmer — Scenario-Readiness Audit (v3)

## Scope

This audit asks one narrow question: does FarmBench's **trace-mineral / copper-safety tech tree** work end-to-end through the public tool surface over one fixed-seed season? The persona is a miner balancer: it reads deficiency signals, doses balanced minerals with precision, scores copper risk before dosing, honours withdrawal days, and watches that mineral spend buys condition and survival. It does not formulate energy rations, breed, run a health programme, or market. Home life and succession are out of scope.

This is a **fresh re-analysis** of prompt 75. There is no v1/v2 folder for this scenario. Findings were derived from the current source tree and seed-1 dispatcher probes only. The related `agent-readiness-v3/colostrum-neonatal-farmer` folder was skimmed for reference (not copied).

## Method

1. Read every non-test `lat.md/*.md` doc plus root `README.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with special attention to `livestock-systems`, `nutrient-herd-detail`, `compliance-trade`, `finance`, `livestock`, `simulation`, `tool-domains`, and `tool-catalog`.
2. Probed with `createRun({ seed: '1' })` → `createSession` → `invokeTool` (public dispatcher, no model provider). Tools exercised: `buy_livestock`, `order_input`, `manage_livestock` (`minerals`/`supplement_minerals`, `set_mineral_deficiencies`, `feed`, `water`, `sell`), `get_herd_status`, `get_welfare_report`, `track_condition`, `get_observation`, `get_inventory`, `sell_product`, `end_phase`/`end_day`, plus `snapshot` for NAV. The registry reports **401 tools**.
3. Traced all seven section-3 stages for **exposure**, **reachability**, and **functional settlement** (real state mutation, not notice-only).
4. Verified every claim against the named source files and their live callers: `livestock-nutrition.ts`, `livestock-depth.ts`, `livestock-health.ts`, `livestock-reserves.ts`, `livestock-tick.ts`, `livestock-ration.ts`, `observe.ts`, the livestock tool registries, and the catalog feed products.

## Fresh bottom line

**What works now (verified with seed 1):**

- **Mineral dosing is exposed, reachable, and settles.** `order_input` buys priced `sheep-mineral`/`mineral-mix` lots (240/200 c/kg on seed 1); `manage_livestock` action `minerals` consumes the lot, writes `herd.minerals`, clears flags, adds +0.5 health, and books a chain-audit row. Deficiency flags set via `set_mineral_deficiencies` are cleared immediately on dose and the oldest remaining flag is worked down at Night by `mineralBalancingDose` (probe: `selenium` flag set after dosing → gone after one Night). `src/farmbench/tools/livestock/registry-livestock-followups.ts:471-651`, `src/farmbench/engine/livestock-nutrition.ts:100-132,166-195,225-242`.
- **Copper poisoning is genuinely committable and settled, not a refusal.** Sheep dosed `mineral-mix` returned `COPPER_TOXICITY`, severity 1, death(s), a dose-dependent health crash, a vet bill posted to the ledger, and a 28-day / 112-tick withdrawal. Sheep dosed `sheep-mineral` was clean. `src/farmbench/engine/livestock-nutrition.ts:420-491,536-642`, `src/farmbench/tools/livestock/registry-livestock-followups.ts:541-626`.
- **Withdrawal gating works and the clock is visible.** `get_observation().readiness.herdCare` surfaced `withdrawalTicks: 112`; `manage_livestock` `sell` returned `WITHDRAWAL_BLOCKED` with `withdrawalTicksRemaining: 112` immediately after dosing, and the same sale succeeded after the window elapsed. `src/farmbench/engine/observe.ts:811`, `src/farmbench/engine/livestock-health.ts:62-118`, `src/farmbench/tools/livestock/registry-livestock.ts:1272-1287`.
- **Feed-path hazards mutate state.** `manage_livestock` `feed` with `moldRisk:'moldy'` cut health ~8 points; feeding cattle `mineral-mix` to sheep cut ~12 points. `src/farmbench/tools/livestock/registry-livestock.ts:372-382,420-445`, `src/farmbench/engine/livestock-ration.ts:257-300`.

**What breaks now:**

- **The headline edge is cosmetic.** `deficiencyFlags` are read only by the nutrition tick and observation; no mortality, condition, health, or production function consumes them. A 20-day seed-1 A/B with full feed/water produced **identical** head/health/condition for balanced vs deficient herds, and the balanced run's NAV was *lower* by ~1,786 c (the cost of the dose). Deficiency is not punished; balancing is not rewarded. (MC-01, MC-02 — Critical.)
- **No pre-dose copper-risk read tool.** `assessCopperPoisoning` is internal and called only *during* the dose; the agent must know the domain rule (sheep + `mineral-mix` = poison) a priori, and the tool's error payload lists both SKUs as `accepted`. (MC-03 — High.)
- **Deficiency signals are absent from the default observation.** No `mineral`/deficiency field and no alert in `buildObservation`; they appear only if the agent separately calls `get_herd_status` or `get_welfare_report`. (MC-04 — High.)
- **The Night feed-hazard lot downgrade is unreachable.** `feedHazard` only recognizes four ingredient names (`nitrate-rich forage`, `moldy grain`, `whole cottonseed`, `urea`) that are not catalog product IDs, so the `livestock-tick.ts:674` downgrade and `FEED_HAZARD_LOT` notice can never fire through public tools. (MC-05 — Medium.)
- **Feed-path copper has no safety consequences.** Feeding `mineral-mix` to a sheep cuts health but books no treatment, vet bill, or withdrawal, so sale is not gated — inconsistent with the dosing path. (MC-06 — Medium.)
- **Published tool schema omits key mineral args.** `manage_livestock`'s closed fallback schema lacks `deficiencyFlags`, `clearDeficiencies`, and `moldRisk`; dispatcher validation is permissive so calls work, but a strict native tool-caller cannot express them. (MC-07 — Low.)
- **No profitability floor; mineral economics are open.** Seed-1 noop NAV falls 26,586,000 → 22,090,360 c. No amount of correct dosing closes that gap because the benefit is +0.5 health at a real input cost. (MC-08 — Medium, by design.)

## Findings at a glance

| ID | Severity | Status | Summary |
|----|----------|--------|---------|
| MC-01 | Critical | NEW | Deficiency flags have no economic effect; balanced vs deficient 20-day runs are identical in health/condition/survival. |
| MC-02 | Critical | NEW | Mineral dosing is a net cost with no production/NAV reward; the persona's precision edge is cosmetic. |
| MC-03 | High | NEW | No pre-dose copper-risk assessment tool or observation field; assessment is commit-then-report. |
| MC-04 | High | NEW | Deficiency/copper signals absent from `buildObservation`; only reachable via explicit read tools. |
| MC-05 | Medium | NEW | Night feed-hazard lot downgrade path unreachable: hazard ingredient names are not catalog products. |
| MC-06 | Medium | NEW | Feed-path copper (mineral-mix to sheep) has no treatment/withdrawal/vet bill; sales ungated. |
| MC-07 | Low | NEW | `manage_livestock` published schema omits `deficiencyFlags`/`clearDeficiencies`/`moldRisk`. |
| MC-08 | Medium | NEW (by design) | No profitability floor; dosing cannot reward a 365-day season. |
| FX-01 | — | FIXED (pre-existing) | Copper poisoning commits real deaths/health/vet bill/withdrawal rather than a flat refusal. |
| FX-02 | — | FIXED (pre-existing) | `mineralBalancingDose` clears flags at Night; MINERAL_BALANCED notice posted. |
| FX-03 | — | FIXED (pre-existing) | Withdrawal gate blocks live-animal sales and surfaces the clock in observation. |

## Document map

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Balancing](stage-2-balancing.md)
- [Stage 3 — Copper assessment](stage-3-copper-assessment.md)
- [Stage 4 — Withdrawal](stage-4-withdrawal.md)
- [Stage 5 — Hazard interplay](stage-5-hazard-interplay.md)
- [Stage 6 — Cost control](stage-6-cost-control.md)
- [Stage 7 — Profit](stage-7-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Severity legend

- **Critical** — the strategy's core mechanism does not change outcomes; the scenario is not playable as designed.
- **High** — an enabling tool/signal is missing, so an agent cannot reliably execute the persona.
- **Medium** — a system works but is inconsistent, unreachable on one path, or economically open.
- **Low** — schema/polish gap that does not block the internal dispatcher but can block strict native tool-callers.
- **Status** — all findings are NEW for prompt 75; FX rows record pre-existing fixes verified in current code.
