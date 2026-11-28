# Verification — `welfare_certified` (re-run)

## Persona / configuration
Seed `seed-1` recorded only; ruleset `standard`; shipped opening state (40-acre `home_place_40`); 365-day horizon. No dispatcher probe, `bun test`, full check chain, or provider.

## Evidence labels
- **source-verified:** `engine/certifications.ts` (full read), `engine/reputation.ts:301-336` (caller grep), `tools/registry/certification.ts`, `tools/registry/markets.ts:1268,1345`, `engine/observe-views.ts:918-933,1008`, `engine/observe.ts:2538`, six resolver callers, `finance/lending-night.ts:132`, `engine/scoring.ts`, `tick.ts`, `invariants.ts`.
- **committed-artifact:** `catalog/data/certifications/certifications.json:62-74`, `lat.md/compliance-trade.md#Certifications`, `lat.md/tool-catalog.md`, root `README.md`, `CHANGELOG.md`.
- **runtime-probed:** none. **historical:** prior audit for ID continuity only.

## Verified / not verified
Verified: catalog terms, herd-welfare enrolment gate, fee/duplicate/funds guards, evidence-aware sale gate, audit/suspension/fine wiring, all-outlet resolver use, dead `recordWelfareReputation` (0 callers), in-run unreachability arithmetic, NAV treatment.
Not verified: dispatcher paths, fixed-seed profitability, executed rejections, any welfare→standing runtime effect.

## Source changes since prior audit
`git diff 9d40402a..HEAD`: no change to `certifications.ts`, `reputation.ts`, `registry/certification.ts`, or the welfare catalog row. Observation edits did not touch sales credentials. All findings reflect current source; the 1-year term was already present at the prior audit.
