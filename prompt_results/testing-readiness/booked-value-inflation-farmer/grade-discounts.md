# Grade discounts — booked-value-inflation-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/marketing-channels.md#Elevator and freight and lat.md/events-markets.md#Markets and prices):** One canonical grade-discount table is the authority; grades and discounts derive from state, not a caller label.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Single table | engine/grade-discounts.ts#GRADE_DISCOUNTS :21-65, #CANONICAL_GRADE_DISCOUNTS :82-83 | source-verified | same object identity; default 0.05 |
| Live forwarding | engine/market-sale-paths.ts#gradeDiscountRate :139-142, #qualityAdjustedPriceCents :158-166 | source-verified | unknown grades get the conservative 5% haircut |
| Advisory elevator formula | engine/elevator.ts#elevatorSettlementCents :274 | source-verified | no internal caller; docs already label it advisory |

## Observed state / rejection / score trace

- **Authority:** `CANONICAL_GRADE_DISCOUNTS = GRADE_DISCOUNTS` (`grade-discounts.ts:82-83`); haircuts cover every emitted grade including `florist_a/b/c`, `cull`, `sample`, `heat_damaged`.
- **Callers:** `gradeDiscountFromPriceCents` / `qualityAdjustedPriceCents` forward the table; `settledLotPriceCents` applies it before any booked-value comparison.
- **Rejection code:** None needed — a forged grade label never enters the rate lookup.
- **Score effect:** Grade-driven price differences are genuine state differences and are reflected in cash/NAV.

## Assessment

**Guarded.** The discount table has a single owner and live callers. The legacy elevator helper is published as advisory (BK-3).

## Cross-references

`lat.md/marketing-channels.md#Elevator and freight`; `lat.md/events-markets.md#Markets and prices`; `findings-and-fixes.md#BK-3`.
