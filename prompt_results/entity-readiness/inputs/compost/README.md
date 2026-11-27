# FarmBench individual-entity audit — `compost` (Finished compost, 4,200¢/acre)

**Entity under audit.** One engine amendment profile `AMENDMENT_PROFILES#compost` (uptake 1.04, water +0.08, N 18 kg/ha, 365-day authored duration). Scope is limited to the state this one amendment changes; crops/soil/weather/labour are audited only where an application directly depends on them.

**Bottom line (source-verified).** The application loop is live: `apply_soil_amendment` is registered once, provider-visible, reachable in M/A/E, posts one cash/fertilizer ledger entry, stores a bounded dated record, and the published uptake/water/N factors are consumed by the Night agronomy system that mutates persisted crop quality and real soil N. Two divergences from the prompt's premise are recorded: compost is **also a validated catalog product** (`soil_amendment.json`) with no inventory-consuming application path, and there is **no timing/window quality gate** — only stacking and expiry penalties.

## Persona / evidence policy

- Fixed seed **1001** (analytical frame); ruleset `standard`; opening canonical; horizon 365 days / 1 crop year, second-season analysis only.
- Source-first. Design docs read: all non-test `lat.md/*.md` plus root `README.md` and `CHANGELOG.md`. No `plans/`, `deferred/`, `bun test`, full check chain or live provider.
- Labels: **source-verified** (current `src/`), **committed-artifact** (dated reference only), **runtime-probed** (none — no operator authorization for a dispatcher probe), **historical** (prior reports, never proof of current status).
- No runtime success is claimed; a source-only audit can establish a defect or an impossibility, not that a dispatcher path succeeds.

## Verdicts

- **Overall: Partially functional.** Core application loop source-live and effective; purchase/inventory premise and best/worst timing premise are not present as described.
- **Technical support: source-supported** through the amendment seam (record → agronomy → soil/crop state, ledger, alerts, invariants).
- **Economic results: not verifiable (source-only).** 4,200¢/acre is an engine constant mirrored in the catalog; no compost counterfactual was probed and one seed cannot establish profitability.

## Stage index

| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity and catalog | [stage-01-identity-catalog.md](stage-01-identity-catalog.md) | engine profile **and** catalog product; duplicated price authority |
| 2 Purchase and inventory | [stage-02-purchase-inventory.md](stage-02-purchase-inventory.md) | direct cash debit; no inventory lot/lead time |
| 3 Application mechanics | [stage-03-application-mechanics.md](stage-03-application-mechanics.md) | 1.04 / +0.08 / 18 kg·ha⁻¹ reach persisted state |
| 4 Best and worst use | [stage-04-best-worst-use.md](stage-04-best-worst-use.md) | stacking + expiry penalty only; no window gate |
| 5 Interaction with the enterprise | [stage-05-enterprise-effect.md](stage-05-enterprise-effect.md) | live yield/water/N paths in Night agronomy |
| 6 Observation and alerts | [stage-06-observation-alerts.md](stage-06-observation-alerts.md) | status tool + wired expiry/over-application alerts |
| 7 Failure modes and recovery | [stage-07-failure-recovery.md](stage-07-failure-recovery.md) | specific, non-destructive reject codes |
| 8 Profit, invariants and repeatability | [stage-08-profit-repeatability.md](stage-08-profit-repeatability.md) | multi-year record; economics unverified |

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, exact fixes and regression scenarios.
- [verification.md](verification.md) — symbol/live-caller table, evidence classes and explicit non-claims.
