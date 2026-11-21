# Stage 1 — Orientation (welfare scores, bands, care ages, neglect flags)

## Intended behavior (lat.md)

`lat.md/livestock-systems.md#Welfare and husbandry` says `welfareBand` names bands, `welfarePremiumMultiplier` prices welfare, `WELFARE_MINIMUM_STANDARD` is the floor, `welfareIndex` aggregates the score, `farmMeetsWelfareStandard` gates the premium, and `transportWelfare` extends it to movement. `lat.md/livestock.md#Herds` says `get_herd_status` publishes each herd's ledger-derived care ages, neglect flag and reasons from `careStatus` so an agent can see due work without hidden truth. `lat.md/community-welfare.md#Animal care` says care ledgers feed welfare scoring and that `careDutyCoverage` maps tasks to lifecycle duties.

## What works now

- `get_welfare_report` is **exposed, reachable, functional**. Registered at phase `*` in `src/farmbench/tools/registry/animal-care.ts:487`, it returns per-herd `score`, `band`, `meetsMinimumStandard`, `premiumMultiplier`, component sub-scores (`spaceScore`, `housingScore`, `healthScore`, `beddingScore`, `sccScore`, `careScore`) and `issues`, plus a farm-level aggregate (`src/farmbench/engine/livestock-welfare.ts:81` `herdWelfare`, `:160` `farmWelfare`). Seed-1 probe: opening layer `H-001` returned `score 80, band good, premiumMultiplier 1.034, issues ['confined']`; range sheep `H-002` returned `score 94, band excellent, premiumMultiplier 1.066, issues []`.
- Banding and pricing are real pure functions: `welfareBand` (`livestock-welfare.ts:52`), `welfarePremiumMultiplier` (`:62`) with `WELFARE_MINIMUM_STANDARD = 50` (`:17`), `WELFARE_PREMIUM_FLOOR = 65` (`:20`), `WELFARE_MAX_PREMIUM = 0.08` (`:23`). `welfareIndex` is an alias of `herdWelfare` (`:219`). The multiplier discounts below 50, is neutral from 50–64, and accrues above 65; the maximum attainable score is 95 (25+20+20+10+10+10), so the achievable ceiling is about 1.069 rather than the nominal 1.08.
- `get_herd_status` is live (`src/farmbench/tools/registry/foundation.ts:64`) and surfaces care ages, `neglected`, and reasons from `src/farmbench/engine/care.ts:213` `careStatus`. Probe confirmed `lastFedDays`, `lastWaterDays`, `lastBeddingDays`, `neglected`, and `healthPenaltyPerDay` update immediately after each `husbandry_task`.

## What is broken / missing now

- **`buildObservation` does not carry welfare.** The per-round `Observation` includes a `HerdCareObservation` (`src/farmbench/engine/observe.ts:254`) with `due`, `neglected`, `withdrawalTicks`, disease and `housingHeadroom`, built at `observe.ts:789-819` — but no `score`, `band`, `premiumMultiplier`, or premium eligibility. The agent must make a separate `get_welfare_report` call to learn where it stands against the 65 premium floor. This is a discovery cost, not a dead end, because that tool is phase-unrestricted.
- **The `herdCare` observation is filtered too narrowly**: it only includes herds where `careStatus(herd, clock).reasons.length > 0 || disease !== undefined || treatments.length > 0` (`observe.ts:789-795`). A herd with **no ledger at all** has `reasons: []` and `neglected: false` (`care.ts:213-252`), so a starving, welfare-collapsing opening herd is absent from this view. (See stage 2 / WP-02.)
- **`farmMeetsWelfareStandard` has no live caller** (`src/farmbench/engine/livestock-welfare.ts:200`; grep finds only the definition). The documented "farm-level buyer standard gate" is a published helper, not an enforced sale gate. Premiums are applied per-herd by price multiplier on the live sale paths instead (stage 6).
- `careDutyCoverage` (`care.ts:349`) has no caller and no tool (WP-05), so the duty-to-task mapping promised by `lat.md/community-welfare.md#Animal care` cannot be read by an agent.

## Exact fixes

1. Add `welfareScore`, `welfareBand`, `premiumMultiplier`, and `meetsPremiumFloor` to `HerdCareObservation` in `src/farmbench/engine/observe.ts:254` and populate them in the `herdCare` projection at `observe.ts:789-819` using `herdWelfare(state, herd)`, so the standard per-round view answers "where do I stand against the premium floor" without an extra call.
2. Widen the `herdCare` filter (`observe.ts:789-795`) to include herds with `healthPct < 60` or empty feed/water reserves, so a starving ledger-free herd surfaces.
3. Either wire `farmMeetsWelfareStandard` into the sale gate on both processing paths, or document explicitly that the gate is price-based only; do not leave a documented gate with no caller.
4. Expose `careDutyCoverage` through `get_welfare_report` or `get_herd_status` (see WP-05).
