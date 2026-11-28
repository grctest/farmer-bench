# Verification — `grass_fed` (re-run)

## Persona / configuration
Seed `seed-1` recorded only; ruleset `standard`; shipped opening state (40-acre `home_place_40`); 365-day horizon. No dispatcher probe, `bun test`, full check chain, or provider.

## Evidence labels
- **source-verified:** `engine/certifications.ts` (full read), `tools/registry/certification.ts`, `engine/observe-views.ts:918-933,1008`, `engine/observe.ts:2538`, six resolver callers, `finance/lending-night.ts:132`, `engine/scoring.ts`, `tick.ts`, `invariants.ts`.
- **committed-artifact:** `catalog/data/certifications/certifications.json:75-87`, `lat.md/compliance-trade.md#Certifications`, `lat.md/tool-catalog.md`, root `README.md`, `CHANGELOG.md`.
- **runtime-probed:** none. **historical:** prior audit for ID continuity only.

## Verified / not verified
Verified: catalog terms, grazing/forage enrolment gate, fee/duplicate/funds guards, evidence-aware sale gate, audit/suspension/fine wiring, all-outlet resolver use, in-run unreachability arithmetic, NAV treatment.
Not verified: dispatcher paths, fixed-seed profitability, executed rejections.

## Source changes since prior audit
`git diff 9d40402a..HEAD`: no change to `certifications.ts`, `registry/certification.ts`, or the grass-fed catalog row (the only catalog change was `pollinator_friendly`). Observation edits did not touch sales credentials. Findings reflect current source.
