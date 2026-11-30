# Stage 8: Interaction with fields, herds, machines and staff

Verify the booking consumes a real field, does not damage neighbours, and substitutes for owned kit without double-counting.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

## Complete trace

`hire-contractor.ts:165-241` resolves service, aliases and a real `fieldId` (rejecting unknown/energy sites); `:245-299` applies enterprise/tillage/trafficability/tile preconditions; `:742-755` validates haul lots. `coop-system.ts#contractorBookingFieldEffect:750-801` writes only the booked field. `hire-contractor.ts:1127-1129,1212-1214` records zero owned-machine wear/fuel; `settleBookingForfeiture` and settlement only touch the named booking.

## Evidence matrix

| Gate | Source symbol | What current source shows | Evidence class |
| --- | --- | --- | --- |
| Exposed | `fieldId`/`field_id` aliases at `:165-166` | Field id required | source-verified |
| Reachable | enterprise/tillage/trafficability checks `:245-299` | Enterprise/tillage/trafficability gates | source-verified |
| Executed | `coop-system.ts:750-801` | Effect limited to booked field | source-verified |
| Effective | field-only mutation | No neighbour damage | source-verified |
| Observable and recoverable | `UNKNOWN_FIELD`/`FIELD_IS_ENERGY_SITE` | Zero owned wear/fuel | source-verified |
| Settled and durable | zero wear/fuel `:1127-1129,1212-1214` | Only named booking settled | source-verified |
| Repeatable and economical | second field untouched | Second field unaffected | source-verified |

## Stage verdict

**Partially functional.** Verdict reflects the stage-specific evidence above; see `findings-and-fixes.md` for ranked gaps.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Low quote-surface/rounding drift remains; no High or Critical finding is open. Post-remediation context: Booked-spray application gate — `coop-system.ts#boundSprayApplication` requires a completed `spray_field` order with matching field and bookingId. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
