# FarmBench individual-entity audit — `seed-* / variety ids`

**Entity.** Seed SKUs and variety ids as priced inventory that becomes a planted crop. Scope limited to the state these inputs change.

**Bottom line (source-verified).** Order → deposit → lead → delivery → inventory → identity-bound planting is live and posts once. Two premises are stale/incomplete: `seed.json` has **17** SKUs (not 15), and the published seed population has a single live caller (canola) and does not reach `createCropStand`.

## Persona / evidence policy
- Fixed seed **1001**; ruleset `standard`; opening canonical; horizon 365 days / 1 crop year, second-season analysis only.
- Source-first; non-test `lat.md/*.md`, `README.md`, `CHANGELOG.md` read. No `bun test`, check chain, provider or dispatcher probe.
- Labels: source-verified / committed-artifact / runtime-probed (none) / historical.

## Verdicts
- **Overall: Partially functional.**
- **Technical support: source-supported** for catalog, ordering, delivery and planting identity.
- **Economic results: not verifiable (source-only).**

## Stage index
| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity and catalog | stage-01-identity-catalog.md | 17 seed SKUs; 9 catalog varieties; realism stub |
| 2 Purchase and inventory | stage-02-purchase-inventory.md | deposit/lead/delivery live and once |
| 3 Application mechanics | stage-03-application-mechanics.md | variety live; population not in stand |
| 4 Best and worst use | stage-04-best-worst-use.md | lot quality/variety timing count; rate does not |
| 5 Interaction with the enterprise | stage-05-enterprise-effect.md | persisted lots bound to crop |
| 6 Observation and alerts | stage-06-observation-alerts.md | shortage/enabling alerts live |
| 7 Failure modes and recovery | stage-07-failure-recovery.md | specific non-destructive codes |
| 8 Profit, invariants and repeatability | stage-08-profit-repeatability.md | structural repeatability only |

Also: findings-and-fixes.md, verification.md.
