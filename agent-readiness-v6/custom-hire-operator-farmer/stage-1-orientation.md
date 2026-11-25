# Stage 1 — Orientation

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

get_contractor_market (*), quote_custom_job (M/A/E), get_reputation (*), get_community (*), get_machinery_status (*), get_profit_levers (*): discover published neighbour offers, owner-hour needs, deadlines, fleet and standing without inventing demand.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/machinery.ts#get_contractor_market — machinery, '*'` | one entry; capacity view | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` | offerId/hours/completed/daysLate admitted via common keys | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | generated closed schema enforced | source-verified |
| Handler | `src/farmbench/tools/registry/market-channels.ts#quote_custom_job` | read-only quote; no settlement | source-verified |
| Engine mutation | `src/farmbench/engine/custom-job-market.ts#publishedCustomJobOffers` | offers derived from neighbours plus posted custom_offer applications | source-verified |
| Scheduler / Night caller | `N/A — quote is synchronous` | no scheduler dependency for a read | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/types.ts#FarmState` | reads neighbours, programsState, reputation seams | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | standing/deadlines surface to agent | source-verified |
| Ledger / NAV / scoring | `N/A — no posting on reads` | orientation is non-settling | source-verified |

## Positive path

quote_custom_job with no offerId lists all published offers with published rate/units/deadline and computed ownerHours; get_contractor_market exposes regional capacity; get_reputation/get_community expose standing.

## Negative / guard path

NO_OFFER for an unknown id or no offers; the caller cannot supply a rate, unit count or client that is not already published, because offers are generated only from neighbours and posted-offer applications.

## Exact citations

- `src/farmbench/tools/registry/machinery.ts#get_contractor_market`
- `src/farmbench/tools/registry/market-channels.ts#quote_custom_job`
- `src/farmbench/engine/custom-job-market.ts#publishedCustomJobOffers`
- `src/farmbench/engine/custom-job-market.ts#customJobOwnerHours`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V26-05 | Low | common-key dependency in the quote/accept schema. |
