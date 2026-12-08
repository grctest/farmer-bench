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

## Enhancement pass

Re-verified against current source (no runtime, no bun test, no lat CLI; runtime not re-probed):

- **Re-verified:** AS-1 (`advisories.ts:60-104`, `info-advice.ts:383-398,732-733`), AS-2
  (`info-economy.ts:144-182`, `observe.ts:1521-1536`), AS-3 (`advisories.ts:38-51`,
  `reputation.ts:108-117`, `market-sale-paths.ts:621`), AS-4 (`observe.ts:1422-1439`).
- **Fix corrected:** AS-1's "multiply fidelity by standingWeight" would invert the intent -
  `STANDING_WEIGHT` is higher for worse standing (`advisories.ts:53-57`). Use division or rename
  to a risk weight.
- **New:** NEW-01, `advisorAdvice` honours a caller-supplied `standing` (`advisories.ts:69-75`).
- **Could not be verified:** a fixed-seed band-change effect on a `plant_field`/`spray_field`
  decision (no path exists in source; runtime not re-probed).

Queries used: `rg 'advisorAdvice|standingRating|standingWeight' src/farmbench`;
`rg 'reputationPriceMultiplier' src/farmbench`; reads of `advisories.ts`, `info-advice.ts:360-410,720-804`,
`observe.ts:1400-1540`, `info-economy.ts:130-190`, `reputation.ts:1-140`.

Evidence classes: 5 source-verified findings (4 original + 1 new); 0 runtime-probed. Summary:
confirmed 4, corrected 0, invalidated 0, new 1.
