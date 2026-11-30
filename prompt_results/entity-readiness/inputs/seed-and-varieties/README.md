# Seed and varieties — individual-entity audit index (renewed 2026-11-30)

**Overall verdict: Partially functional.** Core gap now: Low — Low — Prompt catalog counts stale (Low).

**Entity under audit.** Catalog seed SKUs and variety ids and the state they change; crops/soil/weather/labour are in scope only where a seed/variety action directly depends on them.

**Re-run basis.** Every claim was re-derived from current `src/` on this re-run (2026-11-28). The prompt's numeric premises were re-counted directly from catalog JSON; prior reports were treated as unverified. No `bun test`, check chain, dispatcher probe or live provider was run.

## Bottom line

- **Overall: Partially functional.** Ordering, delivery, integer quantities, lot creation, plant-order population checks, public population read and variety ranking are source-live. The prompt's catalog counts are stale, the population row is only partly persisted into `CropStand`, the realism SKU table is a stub, and five crop ids have no variety row.
- **Technical support: partially source-supported.** Technical support holds for purchase → planting → population factor → yield and for variety ranking; catalog/variety coverage is incomplete.
- **Economic results: not verifiable (source-only).**

## Persona / evidence policy

Fixed seed **1001** (analytical frame), ruleset `standard`, canonical opening, horizon 365 days / one crop year. Labels: **source-verified**, **committed-artifact** (dated reference only), **runtime-probed** (none — no operator authorization), **historical** (prior reports). No runtime success claimed.

**Source counts (re-counted this re-run):** `seed.json` has **17** `seed-*` SKUs (not 15; extras are `seed-cut_flowers`, `seed-sunflower_flowers`); `varieties.json` has **13** variety rows (not 9); engine `VARIETIES` has **13** rows. `realism/seed_skus.json` is a one-rule stub.

## Stage index

| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity and catalog | [stage-01-identity-catalog.md](stage-01-identity-catalog.md) | 17 SKUs / 13 varieties; prompt counts stale |
| 2 Purchase and inventory | [stage-02-purchase-inventory.md](stage-02-purchase-inventory.md) | deposit, lead, delivery, lot, at-most-once consumption live |
| 3 Application mechanics | [stage-03-application-mechanics.md](stage-03-application-mechanics.md) | population + variety ranking reach stand/crop |
| 4 Best and worst use | [stage-04-best-worst-use.md](stage-04-best-worst-use.md) | out-of-band warning only; no hard rejection |
| 5 Enterprise effect | [stage-05-enterprise-effect.md](stage-05-enterprise-effect.md) | populationFactor → yield; variety → quality |
| 6 Observation and alerts | [stage-06-observation-alerts.md](stage-06-observation-alerts.md) | public population guide and stand read live |
| 7 Failure and recovery | [stage-07-failure-recovery.md](stage-07-failure-recovery.md) | specific non-destructive rejections |
| 8 Profit and repeatability | [stage-08-profit-repeatability.md](stage-08-profit-repeatability.md) | persistence via populationFactor; economics unverified |

- [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal status (2026-11-30)

Overall verdict: **Partially functional**. Core gap: Low — Low — Prompt catalog counts stale (Low).

This renewal block supersedes the historical finding lists above; the stage index and persona sections are preserved.

Open findings now:

- `F-01` — Low — Low — Prompt catalog counts stale (Low)
- `F-02` — Medium — Medium — Population not fully persisted into stand (Medium)
- `F-03` — Medium — Medium — `realism/seed_skus.json` is a stub (Medium)
- `F-04` — Medium — Medium — Variety coverage incomplete (Medium)

Resolved since the prior audit:

- Flower variety coverage — **Re-verified fixed:** flower variety rows now exist in catalog and engine and the plant-order warning/read tool is live (`registry-work-order-planting.ts`); `VERNALIZATION_REQUIRED_CHILLING_HOURS`/`stageForStandGdd` (`phenology.ts`) are the current stand authorities

Evidence: source-verified direct reads only; no live provider, `bun test`, full suite, or fixed-seed dispatcher run was performed.
