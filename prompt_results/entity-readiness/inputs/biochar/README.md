# FarmBench individual-entity audit — `biochar` (Biochar, 9,800¢/acre)

**Entity under audit.** One long-duration amendment and the state it changes; crops/soil/weather/labour are in scope only where an application directly depends on them.

**Re-run basis.** Every claim was re-derived from current `src/` on this re-run (2026-11-28). Prior reports were treated as unverified. No `bun test`, check chain, dispatcher probe or live provider was run.

## Bottom line

- **Overall: Partially functional.** Application is source-live and preserves the full 730-day authored duration across the 730-capped `untilDay` stamp. Price authority, inventory consumption and window gating remain unimplemented as described.
- **Technical support: partially source-supported.** Record → Night factors → ledger → alerts → invariants have live callers.
- **Economic results: not verifiable (source-only).** No counterfactual or fixed-seed dispatcher run.

## Persona / evidence policy

Fixed seed **1001** (analytical frame), ruleset `standard`, canonical opening, horizon 365 days with a second-year carryover comparison (biochar persists 730 days). Labels: **source-verified** (current `src/`), **committed-artifact** (dated reference only), **runtime-probed** (none — no operator authorization), **historical** (prior reports). No runtime success claimed.

## Stage index

| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity and catalog | [stage-01-identity-catalog.md](stage-01-identity-catalog.md) | profile + catalog SKU, 730-day duration; duplicated price |
| 2 Purchase and inventory | [stage-02-purchase-inventory.md](stage-02-purchase-inventory.md) | direct cash debit; no inventory-consuming path |
| 3 Application mechanics | [stage-03-application-mechanics.md](stage-03-application-mechanics.md) | uptake 1.07, water +0.12; duration preserved |
| 4 Best and worst use | [stage-04-best-worst-use.md](stage-04-best-worst-use.md) | stacking + expiry only; no window gate |
| 5 Enterprise effect | [stage-05-enterprise-effect.md](stage-05-enterprise-effect.md) | live uptake/water paths; zero N by design |
| 6 Observation and alerts | [stage-06-observation-alerts.md](stage-06-observation-alerts.md) | status + alerts; enabling-tool drift |
| 7 Failure and recovery | [stage-07-failure-recovery.md](stage-07-failure-recovery.md) | specific, non-destructive rejections |
| 8 Profit and repeatability | [stage-08-profit-repeatability.md](stage-08-profit-repeatability.md) | cross-year record; economics unverified |

- [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
