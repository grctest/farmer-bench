# Verification — `organic_transitional` (re-run)

## Persona / configuration
Seed `seed-1` recorded only; ruleset `standard`; shipped opening state (40-acre `home_place_40`); 365-day horizon. No dispatcher probe, `bun test`, full check chain, or provider.

## Evidence labels
- **source-verified:** `engine/certifications.ts` (full read), `tools/registry/certification.ts` (apply/log/get), `engine/observe-views.ts:918-933,1008`, `engine/observe.ts:2538`, six `resolveCertificationSale` callers, `finance/lending-night.ts:132`, `engine/scoring.ts:629-640`, `tick.ts#runTick`, `invariants.ts#assertStateInvariants`.
- **committed-artifact:** `catalog/data/certifications/certifications.json:34-61`, `lat.md/compliance-trade.md#Certifications`, `lat.md/tool-catalog.md`, root `README.md`, `CHANGELOG.md`.
- **runtime-probed:** none. **historical:** prior audit for ID continuity only.

## Verified / not verified
Verified: catalog terms, day-1 reachability (`transition_years:0`, `certifiedAt=clock`), enrolment/fee/practice gates, two-record evidence-aware sale gate, seeded audit wiring, all-outlet resolver use, NAV treatment.
Not verified: dispatcher paths, fixed-seed profitability, executed rejections. Premium arithmetic is source-derived.

## Source changes since prior audit
`git diff 9d40402a..HEAD`: no change to `certifications.ts`, `registry/certification.ts`, or this catalog row; observation edits added capabilities/lineage without touching the sales credentials bare counter. Findings reflect current source.
