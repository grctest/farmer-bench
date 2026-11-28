# FarmBench individual-entity audit — `seed-* / variety ids`

**Entity under audit.** seed-* / variety ids. Narrow scope: this input/state only; other systems in scope only where a direct dependency exists.

**Bottom line (source-verified).** Seed SKU count (17) has drifted from the prompt (15); population now has live order-time/read-tool callers (partial fix) but is not persisted as a generic stand population; variety coverage omits several CROP_IDS.

## Persona / evidence policy

Fixed seed **1001** (analytical frame), ruleset `standard`, opening canonical, horizon 365 days / one crop year; second-season comparison analytic only. No claim that seed 1 or a scripted reference proves the entity.
- Source-first: current `src/` read directly; no `plans/`/`deferred/`, no `bun test`, check chain or live provider.
- Labels: **source-verified** (current `src/`), **committed-artifact** (dated reference only), **runtime-probed** (none — no operator authorization), **historical** (prior reports, never proof).
- No runtime success claimed; source-only can establish a defect or impossibility, not dispatcher success.

## Verdicts

- **Overall: Partially functional.**
- **Technical support: source-supported.**
- **Economic results: not verifiable (source-only).**

## Stage index

| Stage | Document | Bottom line |
|---|---|---|
| Identity and catalog | [stage-01-identity-catalog.md](stage-01-identity-catalog.md) | Catalog SKU count is **17**, not the prompt's 15; the extra two are `seed-cut_flowers` and `seed-sunflower_flowers` |
| Purchase and inventory | [stage-02-purchase-inventory.md](stage-02-purchase-inventory.md) | Ordering, quote, deposit, integer quantity, lead, delivery and lot creation are source-live and at-most-once; no defect … |
| Application mechanics | [stage-03-application-mechanics.md](stage-03-application-mechanics.md) | Population now has a **live order-time caller** (`seedRateSeedsPerAcre` at registry-work-order-planting.ts:796) producin… |
| Best and worst use | [stage-04-best-worst-use.md](stage-04-best-worst-use.md) | Out-of-band populations are warned at plant order and flows into the normalized `populationFactor` and yield ceiling; ex… |
| Interaction with the enterprise | [stage-05-enterprise-effect.md](stage-05-enterprise-effect.md) | Variety traits reach persisted stand sensitivities and GDD target; population reaches yield potential; dependent reads u… |
| Observation and alerts | [stage-06-observation-alerts.md](stage-06-observation-alerts.md) | `get_seed_population` discloses band, planted and final-stand counts with `enablingTool: 'plant_field'`; stand target pl… |
| Failure modes and recovery | [stage-07-failure-recovery.md](stage-07-failure-recovery.md) | Insufficient inventory, non-integer quantity, unknown crop/SKU and cash shortfall are specific non-destructive codes; ou… |
| Profit, invariants and repeatability | [stage-08-profit-repeatability.md](stage-08-profit-repeatability.md) | Lot identity, inventory and seed expense persist across ticks; population/variety effects reach yield |

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, regression pairs, resolved items.
- [verification.md](verification.md) — symbol/live-caller table, evidence classes, non-claims.
