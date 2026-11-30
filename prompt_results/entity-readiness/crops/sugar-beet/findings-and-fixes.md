# Findings and fixes — Sugar beet (`sugar_beet`) (renewed analysis, 2026-11-30 current-source trace)

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated repository file, not runtime proof; **historical** = prior-audit pointer only; **runtime-probed** = fixed-seed dispatcher probe (none were run). No runtime success is claimed.

## Remaining findings (current source)

### SB-01 — Value-factor upside still cannot lift cash at the coop outlet (High)

**Evidence (source-verified).** `market-sale-paths.ts#settledLotPriceCents:267-285` now allows a state-derived factor above 1 when `stateDerivedValueFactor === true` (branch added since the prior audit), and sell-spot (`markets-tool-sell-spot.ts:582`) and specialty (`markets-specialty.ts:1319`) pass the flag. The coop/elevator settlement in `tools/registry/logistics.ts:1629-1662` forwards `settledValueFactor` but NOT `stateDerivedValueFactor`, so the `Math.min(...)` cap at `market-sale-paths.ts:278` still applies there.

**Exact fix.** Pass `stateDerivedValueFactor: true` in the `settledLotPriceCents` call at `tools/registry/logistics.ts#...:1629-1662` for persisted sugar-beet value factors, keeping caller prices refused.

**Positive regression scenario.** A 1.15 state-derived sugar-beet factor lifts the coop payable price above the graded quote.

**Negative regression scenario.** A caller-supplied price or relabelled grade is ignored and never lifts cash.

### SB-02 — Prompt cites private storability symbols; public wrapper exists (Low)

**Evidence (source-verified).** The cited `sugarBeetStorability`/`rootHoldingDays` remain module-private (`crop-quality.ts`); `rootHoldingWindowStatus`/`rootHoldingAlerts` are the live public wrappers.

**Exact fix.** Cite the public wrappers in the prompt/design text, or export the helpers if they are integration points.

**Positive regression scenario.** An auditor navigates from the prompt to a public symbol reporting window/elapsed/exceeded.

**Negative regression scenario.** Removing the internal storability call drops the lot record and fails the root overlay gate.

### SB-03 — Silent 14-day clamp when a root holding profile is missing (Low)

**Evidence (source-verified).** `crop-quality.ts#rootHoldingDays` returns a silent 14-day window for null holding hours; sugar beet has a real 240-720 h profile so the fallback is unreachable for this crop.

**Exact fix.** Emit `UNPUBLISHED_HOLDING_WINDOW` or throw for a root-class crop with no profile.

**Positive regression scenario.** A sugar-beet lot clamps for exactly 20 days and alerts after day 20.

**Negative regression scenario.** A root-class row with null holding hours receives no protected window.

### SB-04 — Published day-130 deadline is non-RMA, not insurance (Low)

**Evidence (source-verified).** `timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS.sugar_beet:935` merges into `FINAL_PLANTING_DAYS`; no sugar-beet RMA prevented-planting profile exists.

**Exact fix.** Document day 130 as advisory or add a calibrated RMA profile.

**Positive regression scenario.** A late planting takes the priced late slope and an advisory signal without paying from a nonexistent policy.

**Negative regression scenario.** A prevented-planting claim for sugar_beet pays nothing.

## Resolved since the prior audit

- **Shared remediation — Caller-controlled pricing / work orders / mulch / grain profile** — closed by `engine/market-sale-paths.ts#settledLotPriceCents:206`. All sale outlets and work-order gates are source-verified.

## Re-verified as functional (no open finding)

- Caller-controlled sale pricing stays fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (sell-spot:563, market-channels:944, markets-specialty:1300, logistics:1629, markets:632, engine/markets:767). **source-verified**.
- Proposed work orders bind or queue before seed consumption (`registry-work-order-activation.ts`, `isBoundWorkOrder`). **source-verified**.
- `timing-curves.ts#MULCH_BONUS_CROPS` (1087-1095) is consumed at harvest (`crop-completion.ts`). **source-verified**.
- `tick.ts#runTick` → `state/invariants.ts#assertStateInvariants` and `scoreFarmRun` persist lots/receivables/NAV across ticks and the year boundary. **source-verified**.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
