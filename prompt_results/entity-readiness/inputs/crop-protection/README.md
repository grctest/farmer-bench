# FarmBench individual-entity audit — `crop protection SKUs`

**Entity.** Catalog crop-protection SKUs as priced inventory applied through `spray_field`. Scope limited to the state these inputs change.

**Bottom line (source-verified).** The loop is live: catalog SKU → order/delivery inventory → gated spray work order → inventory debit + PHI/REI/buffer/resistance effects → observation → ledger/invariants. The prompt's `applySpray` symbol does not exist; the live handler is `applySprayWorkOrder`.

## Persona / evidence policy
- Fixed seed **1001**; ruleset `standard`; opening canonical; horizon 365 days / 1 crop year, second-season analysis only.
- Source-first; non-test `lat.md/*.md`, `README.md`, `CHANGELOG.md` read. No `bun test`, check chain, provider or dispatcher probe.
- Labels: source-verified / committed-artifact / runtime-probed (none) / historical.

## Verdicts
- **Overall: Partially functional** (one stale symbol; no runtime economics).
- **Technical support: source-supported** end to end.
- **Economic results: not verifiable (source-only).**

## Stage index
| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity and catalog | stage-01-identity-catalog.md | 5 validated catalog SKUs |
| 2 Purchase and inventory | stage-02-purchase-inventory.md | inventory consumed at completion |
| 3 Application mechanics | stage-03-application-mechanics.md | `applySprayWorkOrder`, not `applySpray` |
| 4 Best and worst use | stage-04-best-worst-use.md | rate/duplicate/resistance contrast |
| 5 Interaction with the enterprise | stage-05-enterprise-effect.md | efficacy from persisted orders |
| 6 Observation and alerts | stage-06-observation-alerts.md | labels/PHI/REI disclosed |
| 7 Failure modes and recovery | stage-07-failure-recovery.md | specific non-destructive codes |
| 8 Profit, invariants and repeatability | stage-08-profit-repeatability.md | structural repeatability only |

Also: findings-and-fixes.md, verification.md.
