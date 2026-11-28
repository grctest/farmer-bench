# Verification — `organic` (re-run)

## Persona / configuration
Seed `seed-1` recorded only; ruleset `standard`; shipped opening state (40-acre `home_place_40`); 365-day horizon. No dispatcher probe, `bun test`, full check chain, or provider.

## Evidence labels
- **source-verified:** `engine/certifications.ts` (full read: status, reachability, premium, records, audit, suspension, resolver), `tools/registry/certification.ts` (apply/log/get), `tools/registry/observe.ts#get_programs:1217`, `engine/observe-views.ts:918-933,1008`, `engine/observe.ts:2538`, all six `resolveCertificationSale` callers, `finance/lending-night.ts:132`, `engine/scoring.ts:629-640`, `tick.ts#runTick`, `invariants.ts#assertStateInvariants`.
- **committed-artifact:** `catalog/data/certifications/certifications.json:4-32`, `lat.md/compliance-trade.md#Certifications`, `lat.md/information-programs.md`, `lat.md/marketing-channels.md`, `lat.md/tool-catalog.md`, root `README.md`, `CHANGELOG.md`.
- **runtime-probed:** none. **historical:** prior audit only for ID continuity.

## Verified / not verified
Verified: catalog terms, state-gated enrolment, fee posting, evidence-aware sale gate, seeded audit/suspension/fine wiring, all-outlet resolver use, status derivation, NAV treatment, honest unreachability disclosure.
Not verified: any dispatcher path, a fixed-seed profitable year, execution of rejection/recovery paths. The 18%-unreachable fact is source-derived arithmetic, not a runtime probe.

## Source changes since prior audit
`git diff 9d40402a..HEAD` over certification-relevant files shows no change to `certifications.ts`, `registry/certification.ts`, or the certification catalog; only `pollinator_friendly.transition_years` changed (out of scope). Observation changes added capabilities/lineage but did not touch the sales `credentials` bare-counter code. All retained findings reflect current source.
