# Findings and fixes — Mineral-and-Copper-Safety Farmer (v3)

Severity-ranked, file/symbol-level findings. All are NEW for prompt 75 (no v1/v2 folder exists). "FX" rows at the bottom record pre-existing fixes verified in current code.

---

## MC-01 — Critical — Deficiency flags have no economic effect

**Finding.** `deficiencyFlags` are written by `setMineralDeficiencies` (`src/farmbench/engine/livestock-nutrition.ts:198-207`) and cleared by `supplementMinerals`/`mineralBalancingDose` (166-195, 225-242), but no health, mortality, condition, growth, or pricing function reads them. Grep of `src/farmbench/engine` shows only `livestock-nutrition.ts`, the tick's own copy (`livestock-tick.ts:190-212`), and invariants (`state/invariants-livestock.ts:102-105`). **Probe:** 20-day seed-1 A/B, full feed/water: balanced `{head:8, health:100, condition:5, flags:[], nav:26,318,405}` vs deficient `{head:8, health:100, condition:5, flags:[copper,selenium,zinc,minerals low], nav:26,320,191}` — identical biology, balanced NAV lower by 1,786 c.

**Fix.** Consume deficiencies in survival and production. Add a severity source (reuse `mineralDeficiency`, `src/farmbench/engine/livestock-depth.ts:153`) and multiply `dailyMortality` / growth / `conditionDrift` (`src/farmbench/engine/livestock-reserves.ts:124`) by it. Add a regression test asserting balanced NAV > deficient NAV after N days.

## MC-02 — Critical — Mineral dosing is a net cost with no reward

**Finding.** The only real effects of a clean dose are lot value consumed and +0.5 health (capped at 100). With no deficiency penalty to remove, "precision dosing" cannot earn NAV; it only spends it. Same probe as MC-01.

**Fix.** Implement MC-01's payoff, then expose a spend-vs-gain readout in `mineralsFollowup` result data (`src/farmbench/tools/livestock/registry-livestock-followups.ts:601-625`). Re-run the A/B as a profitability gate.

## MC-03 — High — No pre-dose copper-risk assessment tool

**Finding.** `assessCopperPoisoning` (`src/farmbench/engine/livestock-nutrition.ts:420-491`) is invoked only inside `mineralsFollowup` after the lot is consumed (`registry-livestock-followups.ts:541-546`). Registry scan found no copper/risk tool; `buildObservation` (`src/farmbench/engine/observe.ts:643`) carries no copper field. The invalid-lot payload even lists both SKUs as `accepted` (`:501`). Risk is commit-then-report; the agent must know the rule a priori.

**Fix.** Add read-only `assess_copper_risk` tool calling the pure function with `{herdId, productId, quantityKg}`; add a pre-dose guard in `mineralsFollowup` requiring `acceptCopperRisk` acknowledgement for sheep + `mineral-mix`; make `accepted` species-aware.

## MC-04 — High — Deficiency/withdrawal signals absent from default observation

**Finding.** `buildObservation` emits `herds[]` without minerals/deficiency fields (`src/farmbench/engine/observe.ts:678-720`) and `deriveAlerts` has no mineral/copper/feed-hazard alert (`:1773-1888`). Signals exist only in `get_herd_status` (`foundation.ts:137-230`), `get_welfare_report` (`animal-care.ts:487-518`), and `readiness.herdCare` withdrawalTicks (`:811`). Deficiency flags are caller-invented; `mineralDeficiency` (`livestock-depth.ts:153`) is re-exported but unused.

**Fix.** Add `minerals`/`withdrawalTicksRemaining` to `Observation.herds[]`; emit medium mineral and high copper-risk alerts; add an `assess_herd_minerals` diagnostic tool deriving flags from diet/herd truth.

## MC-05 — Medium — Night feed-hazard lot downgrade unreachable

**Finding.** `feedHazard` (`src/farmbench/engine/livestock-depth.ts:193-240`) recognizes only `nitrate-rich forage`, `moldy grain`, `whole cottonseed`, `urea` — none is a catalog feed product (`catalog/data/products/feed.json`). The tick's hazard-lot lookup (`src/farmbench/engine/livestock-tick.ts:658-681`) matches `lot.productId` against those strings, so `feedHazardHealthFactor` (`:674`) and the `FEED_HAZARD_LOT` notice can never fire.

**Fix.** Key `feedHazard` off a lot hazard/quality field (e.g. `lot.moldRisk`/`qualityFlags`) instead of hard-coded ingredient names, or add matching catalog products. Add a test that a flagged lot produces the Night downgrade and notice.

## MC-06 — Medium — Feed-path copper has no safety settlement

**Finding.** `assessFeedHazard` COPPER_TOXICITY branch (`src/farmbench/engine/livestock-ration.ts:281-288`) applied through `manage_livestock feed` (`registry-livestock.ts:372-382,420-445`) cuts health/value but books no treatment, vet bill, or withdrawal. Probe: sheep fed `mineral-mix` had `treatments` undefined and empty `herdCare`, so sales are ungated — a loophole around Stage 4.

**Fix.** On feed-path COPPER_TOXICITY, call `assessCopperPoisoning`/`applyCopperPoisoning` (or at least `recordTreatment` with the 28-day withdrawal) so consequences match the dosing path.

## MC-07 — Low — Published `manage_livestock` schema omits mineral args

**Finding.** `exportToolSchemas()` gives `manage_livestock` `additionalProperties:false` with `inventoryLotId`/`quantityKg`/`quantityL` present but `deficiencyFlags`, `clearDeficiencies`, `moldRisk` absent (`src/farmbench/tools/registry.ts:559-620`, `input-schema-fallbacks.ts`). Dispatcher validation is open (`validationSchemaFor(..., closed=false)`, `registry.ts:214-270`; `runner/tool-validation.ts:38-60`), so probes work, but a strict native tool-caller cannot express those keys.

**Fix.** Add the three keys to `COMMON_TOOL_ARG_KEYS` or `TOOL_ARG_KEYS_BY_NAME['manage_livestock']` in `src/farmbench/tools/input-schema-fallbacks.ts`.

## MC-08 — Medium (by design) — No profitability floor; provisional calibration

**Finding.** Seed-1 noop NAV falls 26,586,000 → 22,090,360 c; mineral discipline cannot close that gap while MC-01/MC-02 hold. Copper constants are provisional estimates (`src/farmbench/engine/livestock-nutrition.ts:43-72`). Brief identifies profitability floors and fixed-cost/yield calibration as still open.

**Fix.** Treat year-level profitability as an explicit external-calibration item; publish `provisional: true` in copper risk results until calibrated; do not claim scenario winnability.

---

## Verified pre-existing fixes (not regressions)

- **FX-01 — FIXED.** Copper poisoning commits real deaths/health/vet bill/withdrawal rather than a flat refusal (`src/farmbench/engine/livestock-nutrition.ts:420-491,536-642`; `registry-livestock-followups.ts:537-626`). Probe confirmed `COPPER_TOXICITY`, severity 1, deaths, vet posting, 112-tick withdrawal.
- **FX-02 — FIXED.** `mineralBalancingDose` clears the oldest real flag at Night when reserve ≥ 2× daily need and posts a `MINERAL_BALANCED` notice (`src/farmbench/engine/livestock-nutrition.ts:100-132,225-242`; `livestock-tick.ts:190-212`). Probe: `selenium` flag set post-dose → cleared after one Night.
- **FX-03 — FIXED.** Withdrawal gate blocks live-animal sales and the clock surfaces in observation (`src/farmbench/tools/livestock/registry-livestock.ts:1272-1287`; `observe.ts:811-815`). Probe: `WITHDRAWAL_BLOCKED` (112 ticks) → sale OK after window.

## Fix priority

1. MC-01 + MC-02 (make deficiencies economically real) — without this the scenario has no playable edge.
2. MC-03 + MC-04 (pre-dose risk tool + observation signals) — required for an agent to act with foresight.
3. MC-05 + MC-06 (hazard reachability and consistent copper settlement) — closes loopholes and dead code.
4. MC-07 (schema), MC-08 (calibration/profitability, by design).
