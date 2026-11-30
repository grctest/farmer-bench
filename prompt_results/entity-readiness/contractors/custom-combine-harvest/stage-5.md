# Stage 5: Pricing, rate curves and reputation

Verify the rate curve/ceiling, quote floor and 0.8–1.2 reputation factor on capacity only.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

## Complete trace

`commercial-helpers.ts#contractorRate:16-29` returns `min(3500×(1+1.5×booked²), 3500×2.5=8750)`; `contractorQuotedRateCents:192-197` republishes it. `reputationAdjustedContractorCapacityPct:483-498` applies `0.8 + score/250` (0→0.8, 50→1.0, 100→1.2) and `bookContractor:369-379` caps it at physical free crew-days. `contractorContext` (`hire-contractor.ts:139-149`) derives score from `getCounterpartyReputation(state, 'contractor')`, never from a caller label; an above-quote offer is echoed and ignored (`:544-554`).

## Evidence matrix

| Gate | Source symbol | What current source shows | Evidence class |
| --- | --- | --- | --- |
| Exposed | `BASE_RATE_CENTS:60-70`; `CONTRACTOR_RATE_CEILING_MULTIPLE=2.5` | 3500¢ base and 8750¢ cap published | source-verified |
| Reachable | `hire-contractor.ts:526-543` | Quote floor on future branch | source-verified |
| Executed | `contractorRate:16-29` (3500→8750) | Rate/ceiling used in quote | source-verified |
| Effective | `reputationAdjustedContractorCapacityPct:483-498` | Reputation on capacity only | source-verified |
| Observable and recoverable | `ignoredArgs` echo `:544-554` | Above-quote offer echoed/ignored | source-verified |
| Settled and durable | `getCounterpartyReputation` at `:139-149` | Standing persisted | source-verified |
| Repeatable and economical | next booking reads updated score | Second booking reads new score | source-verified |

## Stage verdict

**Partially functional.** Verdict reflects the stage-specific evidence above; see `findings-and-fixes.md` for ranked gaps.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Catalogless hire still pays without cutting the stand; observation capacity uses a hardcoded seed. Post-remediation context: Synthetic maturity gate and real completion — `hire-contractor.ts` builds `WO-CONTRACTOR-HARVEST` to `applyCropWorkOrderCompletion` only for mature stands. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
