# FarmBench individual-entity audit — `compost (Finished compost, 4,200¢/acre)`

**Entity under audit.** One amendment input and the state it changes; crops/soil/weather/labour are in scope only where an application directly depends on them.

**Bottom line (source-verified).** `AMENDMENT_PROFILES#compost` (soil-amendments.ts:26-34): cost 4,200¢/acre, uptake 1.04, water +0.08, N 18 kg/ha, 365-day authored duration. The application loop is live and reaches persisted soil/crop state, but the catalog/engine price duplication, the absent inventory-consuming path, and the absent timing/window gate leave the prompt's full premise unmet.

## Persona / evidence policy

Fixed seed **1001** (analytical frame), ruleset `standard`, opening canonical, horizon 365 days / one crop year; second-season comparison is analytic only. No claim that seed 1 profitability proves the entity.
- Source-first: current `src/` read directly; no `plans/`/`deferred/`, no `bun test`, full check chain or live provider.
- Labels: **source-verified** (current `src/`), **committed-artifact** (dated reference only), **runtime-probed** (none — no operator authorization), **historical** (prior reports, never proof of current status).
- No runtime success is claimed; a source-only audit can establish a defect, not that a dispatcher path succeeds.

## Verdicts

- **Overall: Partially functional.** Application mechanics and Night effect are source-live and effective; purchase/inventory and best/worst timing premises are not present as described.
- **Technical support: source-supported** through record → Night agronomy → soil/crop state, ledger, alerts, invariants.
- **Economic results: not verifiable (source-only).** Price is an engine constant mirrored in the catalog; no counterfactual was probed and one seed cannot establish profitability.

## Stage index

| Stage | Document | Bottom line |
|---|---|---|
| Identity and catalog | [stage-01-identity-catalog.md](stage-01-identity-catalog.md) | profile + catalog SKU; duplicated price authority |
| Purchase and inventory | [stage-02-purchase-inventory.md](stage-02-purchase-inventory.md) | direct cash debit; no inventory lot / lead-time consumption |
| Application mechanics | [stage-03-application-mechanics.md](stage-03-application-mechanics.md) | published factors reach persisted soil/crop state |
| Best and worst use | [stage-04-best-worst-use.md](stage-04-best-worst-use.md) | stacking + expiry only; no window gate |
| Interaction with the enterprise | [stage-05-enterprise-effect.md](stage-05-enterprise-effect.md) | live yield/water/N paths in Night agronomy |
| Observation and alerts | [stage-06-observation-alerts.md](stage-06-observation-alerts.md) | status + wired expiry/over-application alerts |
| Failure modes and recovery | [stage-07-failure-recovery.md](stage-07-failure-recovery.md) | specific, non-destructive reject codes |
| Profit, invariants and repeatability | [stage-08-profit-repeatability.md](stage-08-profit-repeatability.md) | multi-year record; economics unverified |

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, exact fixes, regression pairs, resolved items.
- [verification.md](verification.md) — symbol/live-caller table, evidence classes, explicit non-claims.
