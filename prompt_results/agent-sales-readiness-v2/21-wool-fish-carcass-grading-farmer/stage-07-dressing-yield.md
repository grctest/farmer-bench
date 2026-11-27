# Stage 7: Dressing yield

**Auditor question.** Under --seed 1, compare lots with different yields; the price gap must be real.

## Design claim

Yield should be a persisted, state-derived lot property that changes the settlement price.

## Source-verified evidence

`tools/registry/markets.ts#send_to_processing` uses fixed literals: feedlot `0.62` (`:1245`), swine `0.74` (`:1251`), broiler `0.72` (`:1255`); `tools/livestock/registry-livestock-depth.ts:121` holds a separate 0.74 book-value helper. A `src/`-wide search finds no `dressingYieldPct` field, no tool argument and no lot/observation entry. Caller `weightKg`/`transport` values are explicitly ignored (`markets.ts:1350-1362`).

## Runtime / artifact evidence

No two lots can differ in yield under a fixed seed; the required counterfactual is unobservable. The pure-helper probe yields no dressing-yield value because no such helper exists.

## Verdict

**BROKEN for this stage — the mechanic is a hardcoded coefficient, not a lot attribute.**

## Fix

Persist a bounded state-derived `dressingYieldPct` (health/weight/ration), surface it in observation, drive both processing payouts from it, and add a counterfactual test asserting different payout cents for the same head count at different yields.

