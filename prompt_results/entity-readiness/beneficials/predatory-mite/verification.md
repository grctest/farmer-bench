# Verification — `predatory_mite` (re-run)

## Persona / configuration
Seed `seed-1` recorded only; ruleset `standard`; shipped opening state (40-acre `home_place_40`); 365-day horizon. No dispatcher probe, `bun test`, full check chain, or provider.

## Evidence labels
- **source-verified:** `beneficials.ts` (full read), `agronomy.ts:441,1166`, `pests.ts:127-135`, `tick.ts#runTick`, `invariants.ts#assertStateInvariants`, `field-work.ts:463,1294-1340`, `registry.ts:339`, `observe.ts:285`, `observe-alerts.ts:2079`. Caller greps: `beneficialProvenanceId` (0 callers), `beneficialFieldFactor` (scouting/view only), `cropRelevantBeneficialSuppression` (settlement + tool read).
- **committed-artifact:** `catalog/provisional.ts:874`, `catalog/source-register.ts:1420`, `lat.md/precision-agronomy.md#Beneficial insects`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, root `README.md`, `CHANGELOG.md`.
- **runtime-probed:** none. **historical:** prior audit only for ID continuity.

## Verified / not verified
Verified: single registration, schema aliases, handler→engine→ledger, cap, deterministic 28-day expiry, live settlement seam, floor arithmetic (non-binding here), observation view, guards, per-tick invariants, NAV from ledger.
Not verified: paired fixed-seed control run, dispatcher success, executed rejection paths, runtime surfacing of register rows. Charge figure is source-derived arithmetic.

## Source changes since prior audit
`git diff 9d40402a..HEAD`: changes confined to soil-test, worker overtime, observation capabilities/lineage, work-order coverage, and `pollinator_friendly` transition years. `beneficials.ts`, release handler and beneficial catalogue unchanged — all findings reflect current source.
