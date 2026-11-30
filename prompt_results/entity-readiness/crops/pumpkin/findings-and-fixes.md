# Findings and fixes — Pumpkins (`pumpkin`) (renewed analysis, 2026-11-30 current-source trace)

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated repository file, not runtime proof; **historical** = prior-audit pointer only; **runtime-probed** = fixed-seed dispatcher probe (none were run). No runtime success is claimed.

## Remaining findings (current source)

### F-PUMP-02 — `CONTRACT_GATED_CROPS` is a price fallback, not a hard sale prerequisite (High)

**Evidence (source-verified).** `timing-curves.ts#CONTRACT_GATED_CROPS:1037` aliases `CONTRACT_DISCOUNTED_CROPS:1012` and `contractSettlementMode:1048` returns `spot_fallback` with the explicit 'no hard no-sale gate' comment (:1041); pumpkin is a member.

**Exact fix.** Add a fail-closed sale gate keyed on signed-buyer state in `market-sale-paths.ts#settledLotPriceCents`, or document priced-fallback semantics.

**Positive regression scenario.** A contracted pumpkin lot earns the full band.

**Negative regression scenario.** An uncontracted lot takes the 0.8x fallback and cannot earn the premium.

### F-PUMP-01 — Soil-temperature gate is 12 C, not the prompt/design 10 C (Medium)

**Evidence (source-verified).** `timing-curves.ts#PLANTING_SLOPES.pumpkin:125-131` has `minSoilTempC: 12`, while `pumpkin.json#gdd.base_c = 10`; `tools/work-order-planning.ts` registers 12 C as the calibrated gate.

**Exact fix.** If 10 C is intended set `PLANTING_SLOPES.pumpkin.minSoilTempC` to 10; otherwise correct the prompt/design.

**Positive regression scenario.** A 10.5 C seedbed passes for pumpkins.

**Negative regression scenario.** A 7 C seedbed is refused.

### F-PUMP-03 — Pollination effect is catalog `strong`, not `fs25_boosted` (Low)

**Evidence (source-verified).** `pumpkin.json:71#pollination_effect = 'strong'`; `bees.ts:500` maps `strong` with a live caller at `crop-completion-harvest.ts`. **source-verified** historical premise drift.

**Exact fix.** Update the prompt/design to cite `strong`; no code fix needed.

**Positive regression scenario.** A 1 hive/ac placement maximises fruit set.

**Negative regression scenario.** Removing hives cuts realised yield.

### F-PUMP-04 — No runtime proof of hand-harvest labour binding or chilling regrade (Low)

**Evidence (source-verified).** Crew-bound hand harvest is live (`registry-work-order-harvest.ts:485-550`, `handHarvestLabourRequirementForCrop`) and produce grades exist; no dispatcher probe confirmed the chilling curve.

**Exact fix.** Run an authorised fixed-seed playthrough and assert the chilling regrade outcome.

**Positive regression scenario.** A chilled lot grades 'chilled' and earns less.

**Negative regression scenario.** A held-past-14-day lot grades 'rotted'.

## Resolved since the prior audit

- **Advisory legacy stress helper — Legacy helper assumed authoritative** — closed by `engine/agronomy.ts#waterStressKyDiagnostics:166`. Live in observation/view/tool paths.

## Re-verified as functional (no open finding)

- Caller-controlled sale pricing stays fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (sell-spot:563, market-channels:944, markets-specialty:1300, logistics:1629, markets:632, engine/markets:767). **source-verified**.
- Proposed work orders bind or queue before seed consumption (`registry-work-order-activation.ts`, `isBoundWorkOrder`). **source-verified**.
- `timing-curves.ts#MULCH_BONUS_CROPS` (1087-1095) is consumed at harvest (`crop-completion.ts`). **source-verified**.
- `tick.ts#runTick` → `state/invariants.ts#assertStateInvariants` and `scoreFarmRun` persist lots/receivables/NAV across ticks and the year boundary. **source-verified**.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
