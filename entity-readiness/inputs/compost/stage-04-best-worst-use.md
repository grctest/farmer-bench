# Stage 4 — Best and worst use — `compost`

Good use is any active record; misuse (repeated stacking, stale timing) is only bounded by the 6-record cap and 1.2 uptake cap, with no burn/leach/waste penalty and no expiry alert beyond status.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Uptake stacking capped at 1.2 | source-verified | PASS | src/farmbench/engine/soil-amendments.ts#MAX_AMENDMENT_UPTAKE_FACTOR:60, :173-175 |
| Record cap 6 per field | source-verified | PASS | src/farmbench/engine/soil-amendments.ts#MAX_AMENDMENTS_PER_FIELD:57, :111-113 |
| No over-application/waste penalty in profile seam | source-verified | FINDING (Medium) | src/farmbench/engine/soil-amendments.ts (no burn path; cost only) |
| Stale record returns neutral factors | source-verified | PASS | src/farmbench/engine/soil-amendments.ts#isActive:82-96, :163-204 |

## Full trace

- **Public tool/action + exact schema.** `apply_soil_amendment`; no timing/window argument — `clock` determines the window.
- **Registration/availability.** As prior stages.
- **Handler.** Repeated applications append records until cap; each charges full price.
- **Engine mutation.** Factors multiply until capped; no negative consequence beyond cost.
- **Scheduler/Night caller.** Night agronomy reads active records only.
- **Persisted state/invariants.** `field.amendments` bounded.
- **Observation/alert.** `get_amendment_status`; no expiry alert in `buildObservation`.
- **Ledger/NAV.** Each application posts a charge; stacking beyond 1.2 yields no extra effect.
- **Exact source symbols.** `soil-amendments.ts:57-60,82-96,111-113,163-204`; `agronomy.ts:1164`.
- **Evidence class.** Source-verified; no paired runtime run.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PARTIAL. Observable PARTIAL. Settled/durable PASS. Repeatable PASS. Finding: no misuse penalty.

## Stage verdict

**Partially functional** — bounded benefit wired; no bad-use consequence.
