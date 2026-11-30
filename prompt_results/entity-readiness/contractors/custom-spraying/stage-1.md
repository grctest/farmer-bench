# Stage 1: Identity, service ID and discovery

Verify the service id, published constants and exactly one provider-visible registry entry with a complete schema.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

## Complete trace

`contractor-capacity.ts` publishes `BASE_RATE_CENTS.spraying=900`, `PEAK_WEEK.spraying=16`, `SEASON_SPREAD_WEEKS=3`, `BASE_POOL_CREW_DAYS.spraying=40` (`:60-99`). `machinery.ts#CONTRACTOR_SERVICES:400-410` and `CONTRACTOR_SERVICE_LABELS:413-423` carry the id/label; `hireContractorToolEntry` (`hire-contractor.ts:151-160`, order 72, domain machinery, phase M/A/E, `available: externalLaborAllowed`) and `getContractorMarketToolEntry` (`machinery.ts:1982-1988`) are exported and registered at `registry.ts:181`. `exportToolSchemas:807-819` emits both; `availableToolsForState:715-734` hides `hire_contractor` when external labour is disallowed. Exactly one entry per tool name.

## Evidence matrix

| Gate | Source symbol | What current source shows | Evidence class |
| --- | --- | --- | --- |
| Exposed | `contractor-capacity.ts:60-99`; `machinery.ts:400-423`; `registry.ts:181,807-819` | One registry entry, state-derived constants | source-verified |
| Reachable | `hire-contractor.ts:158`; `labour-management.ts:154-156`; `registry.ts:727-729` | available + phase M/A/E + external labour gate | source-verified |
| Executed | `hireContractorToolEntry:151`; `getContractorMarketToolEntry:1982` | Tool entry exported and invoked | source-verified |
| Effective | `bookContractor:352-415` | Constants are the values used | source-verified |
| Observable and recoverable | `exportToolSchemas:807-819` | Schemas exported | source-verified |
| Settled and durable | `SYSTEM_SET_CACHE` keyed by catalog | Registry cache keyed by catalog | source-verified |
| Repeatable and economical | `contractorWeekQuote:309-342` | Same seed gives same quote | source-verified |

## Stage verdict

**Partially functional.** Verdict reflects the stage-specific evidence above; see `findings-and-fixes.md` for ranked gaps.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Low quote-surface/rounding drift remains; no High or Critical finding is open. Post-remediation context: Booked-spray application gate — `coop-system.ts#boundSprayApplication` requires a completed `spray_field` order with matching field and bookingId. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
