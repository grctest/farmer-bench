# Hiring — large-crew multi-foreman farmer

**Verdict: Fully functional for technical hiring — crew economics unproven (CRE-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `get_hire_market`, `hire_worker`, `fire_worker` (`registry/labor.ts`, `labour-management.ts`) | schemas live | source-verified |
| Executed | `hireMarketCandidate:717` returns candidate-derived skill/reliability | caller bounds live | source-verified |
| Guards | 10-hand cap, duplicate ids, wage bands, surge/onboarding | live | source-verified |
| Cost | immediate ledger cost, workers' comp, morale/resignation (`crew-morale.ts:13`) | live | source-verified |
| Economics | no crew ROI band | CRE-01 | committed-artifact |

## Trace

Hiring a deep crew with candidate-derived quality, bounded wages and immediate cost is live. No crew profitability claim (CRE-01).

## How to fix

Add a seed-1 two-foreman/eight-hand driver and catalog-estimated crew ROI.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — CRE-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`. Historical stage analysis above is retained; no runtime probe was run.
