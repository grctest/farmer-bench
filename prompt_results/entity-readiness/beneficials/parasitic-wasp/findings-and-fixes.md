# Findings and fixes — Parasitic wasp (`parasitic_wasp`) (renewed analysis, 2026-11-30 current-source trace)

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated repository file, not runtime proof; **historical** = prior-audit pointer only; **runtime-probed** = fixed-seed dispatcher probe (none were run). No runtime success is claimed.

## Remaining findings (current source)

### BEN-02 — Lot selection is wired but no `beneficial:` catalog product exists (cash-only release) (Medium)

**Evidence (source-verified).** `field-work.ts#release_beneficials:1457-1484` forwards `lotId` as `options.lotId` and `beneficials.ts#beneficialInputProductId:72-74` builds `beneficial:<id>`; `releaseBeneficials:144-160` consumes a matching lot when present and otherwise takes the cash-only path. A source-wide search of `src/farmbench/catalog/` finds no `beneficial:` product row (only provisional/source-register provenance IDs), so no lot can be bought through `buy_input`.

**Exact fix.** Add purchasable `beneficial:<id>` rows to `src/farmbench/catalog/data/products*` and expose them through `buy_input`, or document the cash-only path as the only supported one.

**Positive regression scenario.** A bought `beneficial:<id>` lot is decremented by one unit and the result carries its `lotId`.

**Negative regression scenario.** With no matching lot the release charges cash only and leaves inventory unchanged.

## Resolved since the prior audit

- **BEN-03 — `MIN_SUPPRESSION` was module-private** — closed by `engine/beneficials.ts#MIN_SUPPRESSION:66`. Exported 0.4 and used by the strongest-release floor (`beneficials.ts:287,367`).
- **BEN-04 — `scout_field` omitted active releases** — closed by `tools/registry/field-work.ts:767`. `beneficialReleases: activeBeneficialReleaseView(field, state.clock)` is published in `scout_field`; `observe-alerts.ts:2224` exposes it in alerts.
- **BEN-07 — Provenance never exposed** — closed by `tools/registry/field-work.ts#release_beneficials:1499`. `beneficialProvenanceId` (`beneficials.ts:221`) is returned as `provenanceId`.
- **BEN-09/BEN-10 — Missing release id / duplicate charged again** — closed by `tools/registry/field-work.ts#release_beneficials:1458-1477`. Same-day duplicates return `DUPLICATE_RELEASE` before any ledger post; success returns `releaseId` (:1497).
- **Dead settlement path — Stale `beneficialFieldFactor`-only / dead-settlement claim** — closed by `engine/agronomy.ts#fieldPestSuppression:509 → #cropRelevantBeneficialSuppression:521`. Reaches `fieldPestQuality` at `agronomy.ts:1255`; floor is `Math.max(MIN_SUPPRESSION, 1 - efficacy)`.

## Re-verified as functional (no open finding)

- Caller-controlled sale pricing stays fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (sell-spot:563, market-channels:944, markets-specialty:1300, logistics:1629, markets:632, engine/markets:767). **source-verified**.
- Proposed work orders bind or queue before seed consumption (`registry-work-order-activation.ts`, `isBoundWorkOrder`). **source-verified**.
- `timing-curves.ts#MULCH_BONUS_CROPS` (1087-1095) is consumed at harvest (`crop-completion.ts`). **source-verified**.
- `tick.ts#runTick` → `state/invariants.ts#assertStateInvariants` and `scoreFarmRun` persist lots/receivables/NAV across ticks and the year boundary. **source-verified**.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
