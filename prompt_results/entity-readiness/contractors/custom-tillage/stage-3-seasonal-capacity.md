# Stage 3 — Seasonal capacity windows (peak week 5, 30 crew-days × 0.85–1.15, Gaussian share)

Stage verdict: **Partially functional**. The seeded pool and Gaussian booked share are live and peak exhaustion returns `CONTRACTOR_UNAVAILABLE`; `nextWeekWithCapacity` only tests `remainingPct > 0`, it does not test that enough crew-days fit or that a slot is trafficable, and the two market-read tools disagree on reputation adjustment.

Persona: fixed seed `farmbench`, `standard`, week 5 peak, 365-day horizon. Dispatcher probes **not authorized**; runtime **not re-probed**.

## Evidence matrix

| Material claim | Exact source symbol (file:line) | Evidence class |
|---|---|---|
| Weekly pool = round(30 × (0.85 + 0.3 × seeded draw)), min 1 | `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays` :90-107 (`base` :105, formula :106) | source-verified |
| Gaussian booked share around `PEAK_WEEK=5` with `SEASON_SPREAD_WEEKS=3` | `contractor-capacity.ts#contractorBookedShare` :115-136 (weeksFromPeak :123, exp :124, noise :125-134) | source-verified |
| Remaining capacity % and index | `contractor-capacity.ts#contractorRemainingCapacityPct` :139-150; `#regionalContractorIndex` :167-174 | source-verified |
| 8-week quote table published | `src/farmbench/tools/registry/machinery.ts#get_machinery_status` :206-233; `#get_contractor_market` :854-868 | source-verified |
| 9-week scan exists | `contractor-capacity.ts#nextWeekWithCapacity` :177-188; used in `machinery.ts#bookContractor` failure branch :303-311 and in both market reads :219, :860-862 | source-verified |
| Scan criterion is only `remainingPct > 0`, not crew-day fit | `contractor-capacity.ts#nextWeekWithCapacity` :184-186 (loop condition) | source-verified |
| At 0% remaining, quote rate is 0 and booking returns `CONTRACTOR_UNAVAILABLE` | `contractor-capacity.ts#contractorWeekQuote` :250-253; `#bookContractor` :283-318; `src/farmbench/engine/commercial-helpers.ts#contractorRate` :12-14 | source-verified |
| Higher offer cannot buy capacity | `contractor-capacity.ts#bookContractor` options include `offeredRateCents` :270 but it is never read in :274-318 | source-verified |
| `contractorRate` returns `RangeError` at 0% but the tool guards before calling | `commercial-helpers.ts#contractorRate` :12-14; `machinery.ts#get_machinery_status` :224-227; `get_contractor_market` :857-859 | source-verified |
| `get_machinery_status` applies reputation to remaining pct; `get_contractor_market` does not | `machinery.ts` :214-227 vs :857-862 (`contractorAdjustedRemainingPct` :120-130) | source-verified |
| No trafficability/no-till test in the capacity scan | `contractor-capacity.ts#nextWeekWithCapacity` :176-188; `machinery.ts` :206-233 (`freezing` computed :192-204 but not used to gate quotes) | source-verified |
| Design intent: spring contested window, 0% code, 9-week scan | `lat.md/machinery-labor.md#Contractor capacity` :43-47; `lat.md/tool-catalog.md` :31-35 | committed-artifact |

## Full trace

- **Public tool/action + exact schema.** `get_machinery_status` (action `status`, phase `*`, generated closed schema) publishes `contractor: {weekIndex, quotes[8]}` where each quote has `service`, `weekIndex`, `poolCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `baseRateCents`, `quotedRateCents`, `index`, `nextAvailableWeek` (`machinery.ts` :221-238). `get_contractor_market` (action `get_contractor_market`, phase `*`) publishes `firstWeek`, `weekCount: 8`, `quotes[8]` with raw `weeks` and `nextWeekWithCapacity`, plus `contractorScore` and `cancellationPct` (:870-880). **Evidence: source-verified.**
- **Registration/availability predicate.** `machineryToolEntries` orders 43 and 71.9; both phase `*`, no external-labour predicate, always provider-visible (`registry.ts#providerVisibleTools` :520-522). **Evidence: source-verified.**
- **Handler.** `machinery.ts#get_machinery_status.invoke` :190-233, `#get_contractor_market.invoke` :851-882, both seeded from `context.seed` with `'farmbench'` fallback (:191, :852-853). **Evidence: source-verified.**
- **Engine mutation.** None; quote derivation is pure from seed/week/state. **Evidence: source-verified.**
- **Scheduler/Night caller.** Reads callable in any phase; the scan is recomputed per call, not persisted on a tick. **Evidence: source-verified.**
- **Persisted state + invariants.** Drawdown uses `state.scheduled` `contractor_booking` items via `bookedCrewDaysForWeek` (`machinery.ts#bookedCrewDaysForWeek` :104-118) and reputation from persisted state (`#contractorContext` :120-130). **Evidence: source-verified.**
- **Observation/alert.** `nextAvailableWeek` is the enabling hint in both reads; `buildObservation` itself only carries `npcContractorCapacityPct` and booking ids (`observe-views.ts` :2372-2384) and `profit-opportunities.ts#custom_capacity` names `hire_contractor` with `requires: 'cash and an available contractor week'` (:296-301). **Evidence: source-verified.**
- **Ledger/NAV settlement.** None for reads. **Evidence: source-verified.**
- **Exact source symbols.** `contractor-capacity.ts#contractorPoolCrewDays#contractorBookedShare#contractorRemainingCapacityPct#regionalContractorIndex#nextWeekWithCapacity#contractorWeekQuote#bookContractor`, `machinery.ts#get_machinery_status#get_contractor_market#bookedCrewDaysForWeek#contractorContext`, `commercial-helpers.ts#contractorRate`. **Evidence: source-verified.**

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass | Two read tools publish eight weeks. |
| Reachable | Pass | Phase `*`; no hidden state beyond seed-derived quotes. |
| Executed | Pass | Quote math is live; no runtime probe. |
| Effective | Partial | Peak exhaustion and 0% code live; scan ignores crew-day fit and trafficability (CT-05). |
| Observable/recoverable | Partial | `nextAvailableWeek` present but inconsistent between reads (CT-05), and reputation not applied in one (CT-13). |
| Settled/durable | N/A | Reads only. |
| Repeatable/economical | Not verifiable | No authorized probe; pool reseeding is seed-derived and source-verified only. |

Findings: CT-05, CT-09, CT-13 (see [findings-and-fixes.md](findings-and-fixes.md)).
