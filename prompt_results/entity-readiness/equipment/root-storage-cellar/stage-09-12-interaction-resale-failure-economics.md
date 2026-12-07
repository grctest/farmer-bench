# Stages 9-12: crop interaction, resale/NAV, failure recovery, economics

## Evidence matrix

| Stage | Tool/action & schema | Registration / availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 9 Grade path | Night decay | every ruleset | agronomy Night | `regradedRootGrade` | `agronomy.ts:2139` | lot grade | n/a | value | `crop-quality.ts` (1508-1517) | source-verified |
| 9 Unit isolation | `store_root_crop` | storage domain | `storage.ts` | root-only structure gate | n/a | `INVALID_ROOT_STRUCTURE` | code | none | `storage.ts` (446-457) | source-verified |
| 10 Resale | `sell_structure` / auction | machinery + auction | `machinery.ts` (807,1567), `machinery-auction.ts` (199) | removes asset | n/a | condition-based price | n/a | posts once | `machinery.ts#resaleValueAtCondition` (488), `#auctionRealisedGrossCents` (1822) | source-verified |
| 11 Failure modes | coded refusals | storage domain | `storage.ts` | none on refusal | n/a | unchanged | `DUPLICATE_ID`, `UNSAFE_STORAGE`, `INVALID_ROOT_STRUCTURE` | n/a | `operations.ts` (553); `storage.ts` (469) | source-verified |
| 12 Economics | n/a | n/a | n/a | n/a | n/a | n/a | n/a | n/a | not verifiable | not re-probed |

## Trace notes

**Stage 9 - interaction with crops (partial).** Root lots regrade along a root grade ladder
(`regradedRootGrade`, `crop-quality.ts:1512`) and sugar beet regrades from measured
sugar/tare (1540-1567), so a frosted or over-held lot earns less at settlement. A root lot
cannot be moved into a grain bin because `rootMoveResult` refuses a non-root destination
(`storage.ts:446-457`). Feed diversion and double-sale invariants were not traced.

**Stage 10 - resale, auction and NAV (functional).** Structure resale uses the shared
condition-based valuation (`machinery.ts:488-513`) and auction uses the seeded hammer
formula (`machinery.ts:1822-1878`); both are called from live handlers. A damaged cellar
sells for less because the price is `basis * condition / 100`.

**Stage 11 - failure modes and recovery (partial).** Duplicate build (`DUPLICATE_ID`),
overfill (`UNSAFE_STORAGE`) and wrong-unit (`INVALID_ROOT_STRUCTURE`) all return coded,
non-destructive envelopes (`operations.ts:553`; `storage.ts:446-489`). The failed-asset
consequence for roots is incomplete (see stage 6). `assertStateInvariants` was not read
line by line.

**Stage 12 - profit and repeatability (not verifiable).** Fixed setup seed 42, current
ruleset, "standard diversified farm", 365 days. Not re-probed. No profitability claim is
made from the scripted reference.
