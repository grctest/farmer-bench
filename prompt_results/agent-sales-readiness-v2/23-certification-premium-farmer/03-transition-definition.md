# Stage 3 - Transition definition

Question: check `ORGANIC_TRANSITIONAL_DEFINITION`; is the transitional status honored by the sale path?

## Evidence chain

- Code constant: `src/farmbench/engine/certifications.ts:29-41` - id `organic_transitional`, `transition_years: 0`, `audit_probability_pct: 35`, `premium_pct: 9`, `fee_cents_per_acre: 1500`, `annual_record_requirement: 2`, `crop_ids: ['*']`.
- Catalog twin: `src/farmbench/catalog/data/certifications/certifications.json:33-60` has the same id with `crop_ids` limited to 15 annual crops (no `'*'`), same premium/fee/audit/records.
- Resolution: `certificationsWithTransitional` returns the catalog list unchanged when it already contains `organic_transitional` (`certifications.ts:174-184`), so in this tree the code constant is never used by the tool layer.
- Sale path: `activeCertifications` requires `certificationStatus(...) === 'certified'` (`certifications.ts:205-228`); for a zero-transition definition `transitionEnd = startedAt`, so status is `certified` from the application day (`certifications.ts:100-105`) - transitional is honored as a first-class certified claim, paying its own 9% rate (never the 18% full-organic rate, which is a different definition id and stays `applying` for three years).
- `certificationUnreachableThisRun` is false for zero-transition definitions (`certifications.ts:187-192`), so enrollment needs no `confirm`.

## What works

Transitional organic is reachable in one season, is honored at settlement, and is a distinct program id so a channel requiring `organic` cannot be unlocked by it (`certificationOutletMatches` compares ids, `certifications.ts:523-530`).

## What is broken or missing

- **Two authorities for the same definition diverge.** The code constant says `crop_ids: ['*']`; the catalog says a 15-crop list. Because the catalog wins, the constant is dead code that would silently change eligibility if the catalog entry were removed. `lat.md/compliance-trade.md` describes the code constant's numbers as "the reachable one-season profile" without noting the divergence.
- "Transitional" is not a distinct status: `createCertificationApplication` writes `status: 'certified'` for zero-transition programs (`certifications.ts:812`), so observation shows the same `certified` label as a completed multi-year certification.

## Agent impact

The agent can sell under transitional organic from day one; it must not assume it satisfies a full-organic channel requirement. The divergent constant is a maintenance trap, not a current behaviour bug.

## Fix

- Delete `ORGANIC_TRANSITIONAL_DEFINITION` and rely on the catalog entry, or make the catalog loader the only authority and assert the constant equals it in a unit check.
- If a visible transitional label matters, persist `definition.transition_years === 0 && definition.id.endsWith('_transitional')` as a `transitional: true` flag in the application and show it in `credentials`.
