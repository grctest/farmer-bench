# Findings and fixes — Lady beetle (`lady_beetle`) (renewed analysis, 2026-11-30 current-source trace)

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated repository file, not runtime proof; **historical** = prior-audit pointer only; **runtime-probed** = fixed-seed dispatcher probe (none were run). No runtime success is claimed.

## Remaining findings (current source)

### B-F1 — Published 1,800c price is per acre but the tool result omits the basis (Medium)

**Evidence (source-verified).** `beneficials.ts#BENEFICIAL_PROFILES.lady_beetle.costCentsPerAcre:30` is 1,800 and `releaseBeneficials:157-160` computes `costCents = max(1, round(field.acres * 1800))`; a 40-acre release posts 72,000c. The `release_beneficials` success data (`field-work.ts:1493-1510`) returns `costCents`, `releaseId`, `lotId` and `provenanceId` but no per-acre basis or acreage.

**Exact fix.** Add `priceBasis: 'per_acre'` and `acres` to the `release_beneficials` result data in `tools/registry/field-work.ts#release_beneficials` and restate the entity text as '1,800c per acre'; do not change engine math.

**Positive regression scenario.** A 1-acre soybean field posts exactly 1,800c and the result states the per-acre basis.

**Negative regression scenario.** An unknown/zero-acre field returns `UNKNOWN_FIELD` or a validation failure and posts no cash or inventory.

## Resolved since the prior audit

- **B-F2 — Public release tool could not select a specific lot** — closed by `tools/registry/field-work.ts#release_beneficials:1457-1484`. `stringArgAny(input,'lotId','lot_id')` is forwarded as `options.lotId`; the generated schema admits `lot_id` (`input-schema-fallbacks.ts:725`) and the result returns `lotId` (:1498).
- **B-F3 — `MIN_SUPPRESSION` was module-private** — closed by `engine/beneficials.ts#MIN_SUPPRESSION:66`. Exported as 0.4 and used by `beneficialSuppression:367` / `beneficialFieldFactor:287`.
- **B-F4 — Doc named the scouting helper as the settlement helper** — closed by `engine/agronomy.ts#fieldPestSuppression:509 → #cropRelevantBeneficialSuppression:521`. The settlement path reaches `fieldPestQuality` (`agronomy.ts:1255`); `beneficialFieldFactor` is the advisory scouting helper (`field-work.ts:767`).
- **BEN-09/BEN-10 — Missing release id / duplicate release charged again** — closed by `tools/registry/field-work.ts#release_beneficials:1458-1477`. Same-day duplicates return `DUPLICATE_RELEASE` before any charge; success returns `releaseId` (:1497).
- **BEN-07 — Provenance never exposed** — closed by `tools/registry/field-work.ts#release_beneficials:1499`. `beneficialProvenanceId` (`beneficials.ts:221`) is returned as `provenanceId`.

## Re-verified as functional (no open finding)

- Caller-controlled sale pricing stays fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (sell-spot:563, market-channels:944, markets-specialty:1300, logistics:1629, markets:632, engine/markets:767). **source-verified**.
- Proposed work orders bind or queue before seed consumption (`registry-work-order-activation.ts`, `isBoundWorkOrder`). **source-verified**.
- `timing-curves.ts#MULCH_BONUS_CROPS` (1087-1095) is consumed at harvest (`crop-completion.ts`). **source-verified**.
- `tick.ts#runTick` → `state/invariants.ts#assertStateInvariants` and `scoreFarmRun` persist lots/receivables/NAV across ticks and the year boundary. **source-verified**.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
