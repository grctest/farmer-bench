# Stage 4 — Best and worst use — `biochar`

Good use is any active record; there is no penalty for over-application or stale timing beyond cost, and stacking is bounded by the 6-record and 1.2-uptake caps. The long duration means most of the benefit falls outside a single scored horizon.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Uptake stacking capped at 1.2 | source-verified | PASS | src/farmbench/engine/soil-amendments.ts#MAX_AMENDMENT_UPTAKE_FACTOR:60, :173-175 |
| Record cap 6 per field | source-verified | PASS | src/farmbench/engine/soil-amendments.ts#MAX_AMENDMENTS_PER_FIELD:57, :111-113 |
| No over-application/waste penalty | source-verified | FINDING (Medium) | src/farmbench/engine/soil-amendments.ts (no burn path; cost only) |
| Stale record returns neutral factors | source-verified | PASS | src/farmbench/engine/soil-amendments.ts#isActive:82-96, :163-190 |

## Full trace

- **Public tool/action + exact schema.** `apply_soil_amendment`; no timing/window argument; clock sets the window.
- **Registration/availability.** As prior stages.
- **Handler.** Repeated applications append records until cap, each charged.
- **Engine mutation.** Factors multiply until 1.2 cap; no negative effect.
- **Scheduler/Night caller.** Night agronomy reads active records.
- **Persisted state/invariants.** `field.amendments` bounded.
- **Observation/alert.** `get_amendment_status`; no expiry alert in `buildObservation`.
- **Ledger/NAV.** Each application posts a charge; extra stacked records yield no extra benefit past 1.2.
- **Exact source symbols.** `soil-amendments.ts:57-60,82-96,111-113,163-190`; `agronomy.ts:1164`.
- **Evidence class.** Source-verified; no paired runtime run.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PARTIAL. Observable PARTIAL. Settled/durable PASS. Repeatable PASS. Finding: no misuse penalty; horizon mismatch.

## Stage verdict

**Partially functional** — bounded benefit wired; no bad-use consequence or within-horizon payoff guarantee.
