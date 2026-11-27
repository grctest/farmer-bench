# FarmBench individual-entity audit — `mycorrhizal_inoculant / seed_treatment (Biologicals, 2,600¢ / 1,500¢ per acre)`

**Entity.** One engine amendment profile with published values 2,600¢/acre uptake 1.12 (120 d) and 1,500¢/acre uptake 1.05 (60 d); scope limited to the state this input changes.

**Bottom line (source-verified).** The application loop is live end to end: registered tool → cash/fertilizer ledger posting → bounded dated record → Night agronomy effect → status/alerts → invariants. The prompt's catalog/inventory and timing-window premises are not present as stated; both are recorded with exact fixes.

## Persona / evidence policy
- Fixed seed **1001**; ruleset `standard`; opening canonical; horizon 365 days / 1 crop year, second-season analysis only.
- Source-first; all non-test `lat.md/*.md`, `README.md`, `CHANGELOG.md` read. No `bun test`, check chain or live provider.
- Labels: source-verified / committed-artifact / runtime-probed (none) / historical. No runtime success claimed.

## Verdicts
- **Overall: Partially functional.**
- **Technical support: source-supported** through the amendment seam.
- **Economic results: not verifiable (source-only).**

## Stage index
| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity and catalog | stage-01-identity-catalog.md | engine profile **and** catalog product; duplicate price authority |
| 2 Purchase and inventory | stage-02-purchase-inventory.md | direct cash debit; no inventory/lead time |
| 3 Application mechanics | stage-03-application-mechanics.md | 1.12 / 1.05 / 0 / 0 reach persisted state |
| 4 Best and worst use | stage-04-best-worst-use.md | stacking + expiry penalty only |
| 5 Interaction with the enterprise | stage-05-enterprise-effect.md | live Night yield/water/N paths |
| 6 Observation and alerts | stage-06-observation-alerts.md | status tool + wired alerts |
| 7 Failure modes and recovery | stage-07-failure-recovery.md | specific, non-destructive codes |
| 8 Profit, invariants and repeatability | stage-08-profit-repeatability.md | multi-year record; economics unverified |

Also: findings-and-fixes.md, verification.md.
