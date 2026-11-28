# Verification — `local_csa` (re-run)

## Persona / configuration
Seed `seed-1` recorded only; ruleset `standard`; shipped opening state (40-acre `home_place_40`); 365-day horizon. No dispatcher probe, `bun test`, full check chain, or provider.

## Evidence labels
- **source-verified:** `engine/certifications.ts` (full read), `tools/registry/certification.ts`, `tools/registry/market-channels.ts:385,427-448,916-923,1045`, six resolver callers, `engine/observe-views.ts:918-933,1008`, `engine/observe.ts:2538`, `finance/lending-night.ts:132`, `engine/scoring.ts`, `tick.ts`, `invariants.ts`.
- **committed-artifact:** `catalog/data/certifications/certifications.json:88-110`, `catalog/data/markets/markets.json:123-145`, `lat.md/compliance-trade.md#Certifications`, `lat.md/tool-catalog.md`, root `README.md`, `CHANGELOG.md`.
- **runtime-probed:** none. **historical:** prior audit for ID continuity only.

## Verified / not verified
Verified: catalog terms, day-1 reachability, enrolment/fee/acres guards, one-record evidence gate, seeded audit/suspension, all-outlet resolver use, exact-id buyer access at `food_hub`, boolean premium argument, NAV treatment.
Not verified: dispatcher paths, fixed-seed profitability, executed rejections, any runtime premium at `food_hub`.

## Source changes since prior audit
`git diff 9d40402a..HEAD`: no change to `certifications.ts`, `registry/certification.ts`, `registry/market-channels.ts`, or the local_csa/food_hub catalog rows (only `pollinator_friendly` changed). Observation edits did not touch sales credentials. CER-12 downgrade is based on the exact-id access gate present in current source.
