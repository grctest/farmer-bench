# FarmBench individual-entity audit — `crop protection SKUs`

**Entity under audit.** crop protection SKUs. Narrow scope: this input/state only; other systems in scope only where a direct dependency exists.

**Bottom line (source-verified).** Catalog, ordering, inventory debit, state-derived label/PHI/REI/buffer/resistance gates, observation, ledger and invariants are live and consequential. Residuals: a stale handler name in the prompt, opt-in strict label mode, and no source-only SKU profit attribution.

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
| Identity and catalog | [stage-01-identity-catalog.md](stage-01-identity-catalog.md) | `crop_protection.json` supplies the SKUs with validated price/per-L unit; identity is catalog-backed, not caller-supplie… |
| Purchase and inventory | [stage-02-purchase-inventory.md](stage-02-purchase-inventory.md) | Quote/deposit/order/delivery and inventory lot are source-live; input quotes are catalog/state-derived (v4 wave-1 fix) n… |
| Application mechanics | [stage-03-application-mechanics.md](stage-03-application-mechanics.md) | The live handler is `applySprayWorkOrder` (crop-operations.ts:970), not the prompt's `applySpray` |
| Best and worst use | [stage-04-best-worst-use.md](stage-04-best-worst-use.md) | Under-rate trains resistance; streaky setup loses efficacy; fresh sub-threshold scouting and extreme same-mode resistanc… |
| Interaction with the enterprise | [stage-05-enterprise-effect.md](stage-05-enterprise-effect.md) | Spray efficacy reaches pest pressure and yield/quality through completed work orders; dependent reads consume persisted … |
| Observation and alerts | [stage-06-observation-alerts.md](stage-06-observation-alerts.md) | `buildObservation` and scouting tools disclose resistance, PHI/REI and enabling tools; the pre-booking violation set is … |
| Failure modes and recovery | [stage-07-failure-recovery.md](stage-07-failure-recovery.md) | Certification/specialty, label, threshold and resistance refusals are specific and non-destructive; queued orders have a… |
| Profit, invariants and repeatability | [stage-08-profit-repeatability.md](stage-08-profit-repeatability.md) | Persistence and invariants hold; SKU-attributable profit cannot be isolated from source alone (F-03). |

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, regression pairs, resolved items.
- [verification.md](verification.md) — symbol/live-caller table, evidence classes, non-claims.
