# Findings and fixes — Potatoes (`potato`) (renewed analysis, 2026-11-30 current-source trace)

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated repository file, not runtime proof; **historical** = prior-audit pointer only; **runtime-probed** = fixed-seed dispatcher probe (none were run). No runtime success is claimed.

## Remaining findings (current source)

### F-POT-01 — `CONTRACT_GATED_CROPS` is a price fallback, not a hard prerequisite (High)

**Evidence (source-verified).** `timing-curves.ts#CONTRACT_GATED_CROPS:1037` aliases `CONTRACT_DISCOUNTED_CROPS:1012` which includes potato, and `contractSettlementMode:1048` returns `spot_fallback` with the explicit 'no hard no-sale gate' comment (:1041).

**Exact fix.** Add a fail-closed sale gate keyed to signed-buyer state, or correct the prompt to priced-fallback semantics.

**Positive regression scenario.** A contracted US No. 1 lot earns the full contract band.

**Negative regression scenario.** An uncontracted lot takes the 0.8x fallback and never earns the premium.

### F-POT-02 — Cure temperature bands disagree across catalog, prompt and code (Medium)

**Evidence (source-verified).** Catalog handling notes say 10-15 C at 95% RH for 10-14 days, the prompt says 13-16 C, and `crop-quality.ts#potatoCureOutcome:125` derives 5/8/14/21 curing days from soil-temperature bands.

**Exact fix.** Publish one cure band and drive `potatoCureOutcome.curingDays` from it.

**Positive regression scenario.** A 12-day cure at 14 C reaches US No. 1 with 0.45-0.95 storability.

**Negative regression scenario.** A lot cured outside the published band is graded down.

### F-POT-03 — `fs25_boosted` pollination is a hidden multiplier for a tuber crop (Medium)

**Evidence (source-verified).** `potato.json:71#pollination_effect = 'fs25_boosted'` and `bees.ts:518` maps it; `canonicalPollinationFactor` is live at harvest (`crop-completion-harvest.ts`), but no potato hive-placement decision is surfaced.

**Exact fix.** Gate the boost out for root/tuber crops or surface a genuine hive decision; otherwise mark the flag deprecated for potato.

**Positive regression scenario.** An arranged hive near a potato field is visible and changes a decision the agent can make.

**Negative regression scenario.** Removing the hive seam leaves tuber yield and grade unchanged.

### F-POT-04 — Scoped-machine and mandatory-plow gates not runtime-probed (Low)

**Evidence (source-verified).** Crop-scoped `potato_planter_4row`/`potato_harvester_2row` and the next-season plow are live (`machine-capability.ts#headerCoversCrop`, `crop-completion.ts#PLOW_REQUIRED_AFTER_CROPS:199-202`); no dispatcher probe was run.

**Exact fix.** Run an authorised fixed-seed playthrough asserting generic-planter refusal and the plow requirement.

**Positive regression scenario.** `potato_planter_4row` is accepted and a generic planter is refused at activation.

**Negative regression scenario.** A season after potato cannot plant until the plow order completes.

## Resolved since the prior audit

- **Advisory legacy stress helper — Legacy helper assumed authoritative** — closed by `engine/agronomy.ts#waterStressKyDiagnostics:166`. Live in observation/view/tool paths.

## Re-verified as functional (no open finding)

- Caller-controlled sale pricing stays fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (sell-spot:563, market-channels:944, markets-specialty:1300, logistics:1629, markets:632, engine/markets:767). **source-verified**.
- Proposed work orders bind or queue before seed consumption (`registry-work-order-activation.ts`, `isBoundWorkOrder`). **source-verified**.
- `timing-curves.ts#MULCH_BONUS_CROPS` (1087-1095) is consumed at harvest (`crop-completion.ts`). **source-verified**.
- `tick.ts#runTick` → `state/invariants.ts#assertStateInvariants` and `scoreFarmRun` persist lots/receivables/NAV across ticks and the year boundary. **source-verified**.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
