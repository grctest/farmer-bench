# Verification - advisor standing

## What verified

- `advisorAdvice` and `standingRating` have live callers in `info-advice.ts` (`get_advice`) and `observe.ts` (`get_standing`).
- `standingWeight` is produced and published but read by nothing except payload fields.
- `AdviceObservation` and `adviceObservation` return no hidden `truth`.
- `reputationPriceMultiplier` is live in sale pricing but is not fed by advisor standing.
- `informationNetworkSnapshot` contains no standing or advice.

## What did not verify

- Runtime behaviour: **not re-probed**. No dispatcher probe is authorized and the bash tool was not used.
- Whether a band change alters a `get_field_status`-visible decision: source shows no path, but this was not executed.
- Profitability: out of scope; `README.md:3` reports the scripted reference year unprofitable on seeds 1-3.

## rg queries

- `rg 'advisorAdvice|standingRating|standingWeight' src/farmbench` -> `advisories.ts`, `info-advice.ts:4,378,383,398,733`, `observe.ts:9,1424`, `public/engine.ts:273,838`, `public/engine-core.ts:8`.
- `rg 'reputationPriceMultiplier' src/farmbench` -> `reputation.ts:109,128,196,511`, `buyer-standing.ts:17,83,131`, `elevator.ts:892-1366`, `market-sale-paths.ts:17,621`.
- `rg 'informationNetworkSnapshot' src/farmbench` -> `info-economy.ts:144`, `observe.ts:111,1533`.

## Evidence summary

8 stage docs; 4 findings (High 1, Medium 2, Low 1); all source-verified.

## Fixed setup

Runtime not re-probed. Fixed evidence setup per brief: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. (The prompt suggests `--seed 1`; no dispatcher probe is authorized, so the seed is recorded as setup only.)
