# Verification — `lacewing` (re-run)

## Persona / configuration actually used

Seed `seed-1` recorded only; ruleset `standard`; shipped opening state (40-acre `home_place_40`); horizon 365 days (yearIndex 0, days 1–365). No dispatcher probe, no `bun test`, no full check chain, no live model provider.

## Evidence labels

- **source-verified (primary):** `src/farmbench/engine/beneficials.ts` (full read), `agronomy.ts` (`fieldPestSuppression:441`, `fieldPestQuality:1166`), `tick.ts#runTick`, `state/invariants.ts#assertStateInvariants`, `tools/registry/field-work.ts` (`release_beneficials:1294`, `scout_field:595`), `tools/registry.ts:339`, `observe.ts:285`, `observe-alerts.ts:2079`, `core/ids.ts#uniqueBeneficialReleaseId`. Caller searches: `beneficialProvenanceId` (0 external callers), `beneficialFieldFactor` (scouting + view only), `cropRelevantBeneficialSuppression` (settlement + tool read), `activeBeneficialReleaseView` (observation only).
- **committed-artifact:** `catalog/provisional.ts:856-859`, `catalog/source-register.ts:1392-1403`, `lat.md/precision-agronomy.md#Beneficial insects`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, root `README.md`, `CHANGELOG.md`.
- **runtime-probed:** none. Every dispatcher-path claim is explicitly withheld.
- **historical:** prior deliverable in this folder read once to preserve finding IDs and identify stale claims; it established no current status.

## What was verified

Exactly one `release_beneficials` registry entry; correct domain/phase; provider-visible; schema groups admit field/beneficial aliases; handler → engine → ledger path; six-release cap; deterministic 35-day expiry; live suppression seam into `fieldPestQuality`; `MIN_SUPPRESSION` floor arithmetic; observation view; failure guards; invariant call on each tick; NAV/scoring read from ledger.

## What was NOT verified / limitations

- No fixed-seed paired release-vs-control run; quality deltas and entity profitability are source-derived mechanism only.
- No proof a dispatcher path succeeds; no rejection path was executed at runtime.
- Catalog/register rows are dated artifacts, not proof today's tool surfaces them.
- `beneficial:` product absence was checked by directory-wide grep of `catalog/data/**/*.json`.

## Source changes since the prior audit

`git diff 9d40402a..HEAD` over the relevant files shows changes only to soil-test sampling, worker overtime, observation capabilities/lineage, work-order coverage invariants, and `pollinator_friendly` transition years — **none** touch `beneficials.ts`, the release handler, or the beneficial catalogue. All retained beneficial findings therefore still reflect current source; the two reclassified items in `findings-and-fixes.md` are honest re-reads, not claim-fixes.
