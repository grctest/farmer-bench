# Crop protection SKUs — individual-entity audit index (renewed 2026-11-30)

**Overall verdict: Partially functional.** Core gap now: Medium — Medium — Strict-label mode is opt-in (Medium).

**Entity under audit.** Catalog crop-protection SKUs and the state a spray changes; crops/pests/weather/labour are in scope only where a spray action directly depends on them.

**Re-run basis.** Every claim was re-derived from current `src/` on this re-run (2026-11-28). No `bun test`, check chain, dispatcher probe or live provider was run.

## Bottom line

- **Overall: Partially functional.** `spray_field` books a work order with hard label/PHI/REI/plant-back/buffer gates and `applySprayWorkOrder` settles it into real pest/resistance/inventory state; `resistanceFactorAfterSpray` is consumed on a live path. The prompt's handler name is stale, and strict compliance blocking is opt-in — `standard` prices pollinator/bee-hazard exposure rather than blocking it.
- **Technical support: source-supported** for the core loop (booking → work order → settlement → resistance → observation).
- **Economic results: not verifiable (source-only).**

## Persona / evidence policy

Fixed seed **1001** (analytical frame), ruleset `standard`, canonical opening, horizon 365 days. Labels: **source-verified**, **committed-artifact** (dated reference only), **runtime-probed** (none — no operator authorization), **historical** (prior reports). No runtime success claimed.

**Catalog (source-verified):** `crop_protection.json` supplies five SKUs (`herbicide-broadleaf` 1850¢/L, `herbicide-grass` 2200¢/L, `insecticide-generic` 3400¢/L, `fungicide-generic` 4100¢/L, `fungicide-blight` 4800¢/L).

## Stage index

| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity and catalog | [stage-01-identity-catalog.md](stage-01-identity-catalog.md) | five validated SKUs; no caller price |
| 2 Purchase and inventory | [stage-02-purchase-inventory.md](stage-02-purchase-inventory.md) | order/delivery/lot; inventory debited at settlement |
| 3 Application mechanics | [stage-03-application-mechanics.md](stage-03-application-mechanics.md) | work-order settlement changes real state |
| 4 Best and worst use | [stage-04-best-worst-use.md](stage-04-best-worst-use.md) | under-dose/over-mix resistance; strict opt-in |
| 5 Enterprise effect | [stage-05-enterprise-effect.md](stage-05-enterprise-effect.md) | efficacy/pest/yield paths consume persisted truth |
| 6 Observation and alerts | [stage-06-observation-alerts.md](stage-06-observation-alerts.md) | scouting/resistance disclosures |
| 7 Failure and recovery | [stage-07-failure-recovery.md](stage-07-failure-recovery.md) | specific non-destructive reject codes |
| 8 Profit and repeatability | [stage-08-profit-repeatability.md](stage-08-profit-repeatability.md) | residue persistence; economics unverified |

- [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal status (2026-11-30)

Overall verdict: **Partially functional**. Core gap: Medium — Medium — Strict-label mode is opt-in (Medium).

This renewal block supersedes the historical finding lists above; the stage index and persona sections are preserved.

Open findings now:

- `F-02` — Medium — Medium — Strict-label mode is opt-in (Medium)
- `F-03` — Low — Low — Economics not attributable (Low)

Resolved since the prior audit:

- `F-01` — **Resolved:** the live handlers are `applySprayWorkOrder` / `createSprayWorkOrder` and `resistanceFactorAfterSpray`; `carryoverPlantBackDays`/`carryoverPlantBackMet` (`application-constraints.ts`) and `SPRAY_DRIFT_RISK_TOLERANCE` (`community.ts`) are current

Evidence: source-verified direct reads only; no live provider, `bun test`, full suite, or fixed-seed dispatcher run was performed.
