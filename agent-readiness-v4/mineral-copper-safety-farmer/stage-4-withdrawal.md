# Stage 4 — Withdrawal (v4)

**Intended behavior (lat.md).** Copper dosing should start a withdrawal that blocks sales until it elapses (`lat.md/compliance-trade.md#Food safety`).

**Works now.** Copper poisoning posts a `withdrawalTicks` treatment (112 ticks; `src/farmbench/tools/livestock/registry-livestock-followups.ts:630,636`), `get_observation().readiness.herdCare` surfaces the clock, and `manage_livestock sell` blocks with `WITHDRAWAL_BLOCKED`/`withdrawalTicksRemaining` (`src/farmbench/tools/livestock/registry-livestock.ts:1272-1287`). New in v4: the treat action rejects a caller `withdrawalTicks` below the catalog label minimum with `WITHDRAWAL_TOO_SHORT {minimumWithdrawalTicks}` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:996-1017`), so a label cannot be zeroed.

**Broken / missing.** The feed-path copper exposure (`mineral-mix` fed to sheep) still books no treatment and therefore no withdrawal (MC-06); it only cuts health. So a seller can dose via feed and sell immediately, bypassing Stage 4.

**Exact fixes.** On feed-path COPPER_TOXICITY, call `applyCopperPoisoning` or `recordTreatment` with the 28-day withdrawal so both paths gate sales identically.
