# FarmBench individual-entity audit — `home_place_40`

**Entity.** One parcel: 40 acres, soil class B, home_yard/shed/hopper, starting lease, 22,500¢/acre rent. Scope limited to the state that makes its ownership and productivity real: soil, history, zones, drainage, lease and sale.

**Bottom line (source-verified).** Every stage in the prompt has a live implementation: catalog identity, tenure settlement, lease timing, soil/trafficability, rotation memory, zones, drainage, auction reserve, observation, lien-guarded sale and invariants. Two documentation drifts are recorded: private constants cited as symbols, and a stale "no live caller" note on six helpers.

## Persona / evidence policy
- Fixed seed **1001**; ruleset `standard`; opening canonical; horizon 365 days / 1 crop year, second-season analysis only.
- Source-first; non-test `lat.md/*.md`, `README.md`, `CHANGELOG.md` read. No `bun test`, check chain, provider or dispatcher probe.
- Labels: source-verified / committed-artifact / runtime-probed (none) / historical.

## Verdicts
- **Overall: Partially functional** (documentation drift; economics unverified).
- **Technical support: source-supported** across all 12 stages.
- **Economic results: not verifiable (source-only).**

## Stage index
| # | Document | Bottom line |
|---|---|---|
| 1 | stage-01-identity-catalog-discovery.md | catalog-backed identity and features |
| 2 | stage-02-acquisition-and-tenure.md | closing cost/gain/net post once |
| 3 | stage-03-lease-terms-and-renewal.md | notice/installments/expiry live |
| 4 | stage-04-soil-state-and-quality.md | soil physics + NAV adjustment live |
| 5 | stage-05-field-condition-and-trafficability.md | condition gates published |
| 6 | stage-06-crop-history-and-rotation-memory.md | 4-season memory persists |
| 7 | stage-07-spatial-zones-and-per-zone-truth.md | zones committed and observable |
| 8 | stage-08-drainage-and-water-interaction.md | tile/blowout/repair live |
| 9 | stage-09-auction-and-neighbour-competition.md | engine reserve; no forged bid |
| 10 | stage-10-observation-and-alerts.md | features/deadlines disclosed |
| 11 | stage-11-sale-capital-gain-and-lien.md | lien guard; single posting |
| 12 | stage-12-profit-invariants-and-repeatability.md | structural only; economics unverified |

Also: findings-and-fixes.md, verification.md.
