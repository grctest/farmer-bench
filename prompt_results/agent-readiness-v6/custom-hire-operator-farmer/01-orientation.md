# Stage 1 — Orientation

> **Audit configuration.** `rulesetId = realism_v1` · opening scenario `standard` (`CANONICAL_OPENING_ID`) · horizon 365 days / 1,460 ticks · **seed: none executed** in this source-only audit (fixed settings fallback `'1'`). No tests, full check chain, dispatcher probe or live model provider were run.

Persona: the custom-hire operator discovering published neighbour offers, owner-hour requirements, deadlines, regional contractor capacity, fleet state and standing before spending anything.

## Gate verdicts

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | **Pass** | All six stage tools are registered exactly once in the immutable registry; no placeholder, no shadow registration (verified by per-name `grep` over `src/farmbench/tools/**`). |
| Reachable | **Pass** | All are phase-available from the opening state with no prerequisite domain, cash or certification gate. |
| Executed | **Pass** (read-only) | Each handler is a real engine read; none is a notice-only stub. |
| Effective | **Partial** | Offers, owner hours, capacity and standing are real; offer deadlines are decorative and `buyerStanding` is display-only. |
| Observable / recoverable | **Partial** | Every read names its state, but neighbour custom-job offers never appear in observation, and nothing surfaces an accepted job after acceptance. |
| Settled / durable | **n/a** | Read-only stage; no settlement. |
| Repeatable / economical | **Pass** for reads; **Fail** for repeatable *supply* (see Stages 3/7). |

## Evidence matrix

| Tool / action | Exact schema | Registration & availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `get_contractor_market` | No hand-written schema; generated fallback, handler reads no args. | `machineryToolEntries` order 71.9, `machinery` domain, phase `*`, no `available`/`prerequisite`. | Inline `invoke` → `contractorMarketView(state, seed, 8)`. | None (pure read). | None. | Reads `scheduled` items of kind `contractor_booking` through `contractorContext` → `bookContractor` per service/week; no writes. | Read-only; no alert. | None. | `src/farmbench/tools/registry/machinery.ts#contractorMarketView`, `#get_contractor_market` (line 1949); `src/farmbench/engine/contractor-capacity.ts#contractorWeekQuote`. | source-verified |
| `quote_custom_job` | No hand-written schema; fallback from COMMON union (`offerId`, `id`; `hours`/`completed`/`daysLate` also present but unused by the read). | `marketChannelsToolEntries` order 78.5, `markets` domain, phase `M/A/E`, no gate. | Inline `invoke` → `quoteCustomJob(state, offerId)` (lines 1390–1401). | None. | None. | Reads neighbours + `programsState.applications` (`custom_offer:` rows) + `extendedSystems.customJobMarket.acceptedOfferIds`; writes nothing. | Read-only; no alert. | None. | `src/farmbench/engine/custom-job-market.ts#quoteCustomJob` (285–318), `#publishedCustomJobOffers`, `#customJobOwnerHours`. | source-verified |
| `get_reputation` | Generated fallback; handler reads `counterpartyId`/`counterparty_id`/`id`. | `communityToolEntries` order 83, `community` domain, phase `*`, no gate. | Inline `invoke` → `getCounterpartyReputation` / `findNeighbour` + `communityTermsMultiplier`. | None. | None. | Reads `state.reputation.counterparties` and neighbour standing. | Read-only. | None. | `src/farmbench/tools/registry/community.ts#get_reputation`; `src/farmbench/engine/reputation.ts#adjustReputation` (196). | source-verified |
| `get_community` | Generated fallback; handler reads no args. | `communityToolEntries` order 84, phase `*`, no gate. | Inline `invoke` → `communityReport(state)`. | None. | None. | Reads neighbours, complaint records, food-bank intake, equipment loans. | Read-only. | None. | `src/farmbench/tools/registry/community.ts#get_community`; `src/farmbench/engine/community.ts#communityReport`. | source-verified |
| `get_machinery_status` | Generated fallback; handler reads no args. | `machineryToolEntries` order 43, phase `*`, no gate. | Inline `invoke` → fleet rows, `contractorMarketView`, equipment catalog, weather/cold state. | None. | None. | Reads `machinery.machines`, lease stamps, maintenance/service clocks, `scheduled` contractor bookings. | Read-only; publishes cold/service state. | None. | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (order 43). | source-verified |
| `get_profit_levers` | Generated fallback; `focus` is in the common key set. | `profitLeversToolEntries` order 151.5, `finance` domain, phase `*`, `readOnly: true`, no gate. | Inline `invoke` → `visibleValidatedProfitOpportunities(state)` + `fullOpportunityReport(state)`. | None. | None. | Reads `PROFIT_OPPORTUNITIES` availability; `custom_work` lever points at `record_ancillary_income`, not the neighbour-job sell path (lines 306–317). | Read-only. | None. | `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`; `src/farmbench/engine/profit-opportunities.ts#opportunityAvailabilityReport`. | source-verified |

## Complete trace

1. **Registry → provider surface.** `TOOL_REGISTRY` is assembled from the ordered domain arrays (`src/farmbench/tools/registry.ts#TOOL_REGISTRY`, lines 844–905) and `TOOL_BY_NAME` throws at module load on any duplicate. `providerVisibleTools()` (968–970) filters on `placeholder`/`agentSafe`; none of these six sets either. `exportToolSchemas()` (1157+) projects the same admission set, so each appears exactly once.
2. **Availability.** `availableToolsForState` (registry.ts 1054+) applies `isAgentAdmitted`, each `available(state)` predicate, `prerequisite` domains, the `hire_contractor` external-labour gate and the livestock-only set. None of the six declares a gate, so all are available every phase (the `M/A/E` entries are absent only at Night/reflection).
3. **Dispatch.** `invokeToolCore` (dispatcher.ts 1084+) applies guards, then `normalizeToolArgKeys` and `validateToolArgs` (tool-validation.ts 252–327), then the handler. Every tool here is a read, so no state can be mutated.
4. **Effect.** Each handler returns the input state unchanged. Engine reads:
   - `publishedCustomJobOffers` (custom-job-market.ts 218–272): one offer per `farm`/`coop` neighbour (alternating `custom_harvest`/`custom_tillage`, rate `4,000 + (index % 4) × 500`¢, units `2 + (index % 3)`, `deadlineDay = min(365, day + 7 + index % 5)`), plus `custom_offer:<key>:<rate>:<units>:<licence>` rows.
   - `customJobOwnerHours` (205–211) = `round(units × hoursPerUnit + max(0, offFarmHours))`, hours/unit harvest 2 / tillage 1.5 / spraying 1 / hauling 0.5 / custom_work 1, against a 12-hour daily budget.
   - `contractorWeekQuote` for 9 services × 8 weeks, adjusted by persisted bookings and contractor reputation.
   - reputation/community readers and the profit-opportunity report.
5. **Observation/alert.** `buildObservation` publishes the `customHire` slice only from `publishedCustomWorkOffers` (posted offers, `observe-views.ts` 1833–1854), not from `publishedCustomJobOffers`. No alert names `quote_custom_job` or `accept_custom_job`.
6. **Ledger/NAV.** Nothing posts.

## Source-derived facts the persona must know

- The opening publishes **three** sell-side offers: `neighbour-hansen` (harvest, 4,000¢ × 2 = 8,000), `neighbour-orchard` (tillage, 4,500¢ × 3 = 13,500) and `neighbour-coop` (harvest, 5,000¢ × 4 = 20,000). Gross potential 41,500¢. The beekeeper, water body, town and food bank are not `farm`/`coop` (`catalog/data/community/neighbours.json`), so they author nothing.
- Each offer needs 4 / 4.5 / 8 owner hours, all under the 12-hour per-job budget.
- `deadlineDay` is recomputed from the current clock on every read and is never read by `acceptCustomJob` (the only reads in `src/farmbench/**` are the writes at lines 232 and 265). Lateness exists only if the caller passes `daysLate > 0`.
- `quote_custom_job` reports contractor `buyerStanding` (line 303), but the accepted rate is `4,000 + (index % 4) × 500` regardless of standing.

## Findings

- **CH-06** (High) — static one-shot neighbour supply, rolling unenforced deadlines.
- **CH-07** (Medium) — standing is reported but not priced into offers.
- **CH-11** (Medium) — observation does not expose the neighbour offer board or accepted jobs.
- **CH-14 / F26-02** (Low) — no per-tool schema/fallback entry for quote/accept.
- **CH-15** (Low) — `nextAvailableWeek` semantics.
