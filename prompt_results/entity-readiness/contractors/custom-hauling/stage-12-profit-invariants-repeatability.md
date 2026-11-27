# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Partially functional; economic viability not verifiable.** Source-only reasoning establishes one impossibility-class defect (fractional cost → Night ledger fault) and a 10× default mispricing; it cannot establish dispatcher success or profitability. No fixed-seed 365-day run was executed (probes not authorized). Evidence labels: **source-verified** for source rows, **committed-artifact** for design intent; **no runtime-probed claims**.

## Evidence matrix

| Claim | Gate | Evidence (file:symbol:line) | Class | Result |
| --- | --- | --- | --- | --- |
| Pool reseeds deterministically each season from seed + week | Repeatable | `contractor-capacity.ts#contractorPoolCrewDays` :90–107 (`uniform(seed,'contractors',weekIndex*7,...)`); week derived from `day` only `machinery.ts:205, 855, 1091` | source-verified | Pass (source-derived) |
| Standing persists across tick/year boundary | Repeatable | `reputation.ts#adjustReputation` :134–150; `runTick` preserves state except systems `tick.ts:80–104` | source-verified | Pass |
| Quote "history" is derived, not persisted | Repeatable | `contractorWeekQuote` pure :229–256; no quote store in `FarmState` | source-verified | Pass (by design) |
| Guard paths fail safely: peak starvation, missing field, wrong phase, 0% capacity, cancellation, phantom delivery | Repeatable | `machinery.ts:994–997, 1100–1109, 1201–1210, 1443–1458`; phase only at provider list (CH-08); no phantom delivery `coop-system.ts:398` | source-verified | Partial (CH-08) |
| Invariants survive next tick/phase/year | Repeatable | `runTick` asserts `assertStateInvariants` `tick.ts:99`; ledger-cash equality `invariants.ts:699–700`; scheduled id uniqueness `:831`, dueDay bounds `:942` | source-verified | Pass |
| Terminal NAV includes the expense and real inventory change | Settled | `scoring.ts:506–508`, `outstandingObligationsCents` :1015–1027 excludes pending bookings (CH-07) | source-verified | Partial (CH-07) |
| Fixed-seed 365-day run reaches terminal state without harness faults | Repeatable | **Not probed** (no dispatcher authorization). Source shows CH-01 can fault a Night tick with schema-valid fractional acres | not runtime-probed | Unverified |
| Entity profitability | Economic | 700¢ reference rate cannot establish profitability; default quote is 10× low (CH-02); one seed cannot establish entity economics | source-verified + not runtime-probed | **Not verifiable** |
| Design intent: capacity/rate/cancellation/reputation model | Intent | `lat.md/machinery-labor.md#Contractor capacity` :43–47; `lat.md/engine-support.md` :45–47; `lat.md/plan-prompts.md#Contractors and experts` :31–35 | committed-artifact | Context |

## Full trace

| Trace element | Source reality |
| --- | --- |
| Public tool/action + exact schema | Full cycle: `get_machinery_status` / `get_contractor_market` / `get_competitors` (quotes, capacity, source, score) → `hire_contractor` with `startDay`/`bookOnly` → optional `cancel_contractor_booking` → real delivery via separate `sell_spot`+`scheduleHaul`/`haul_load` path (out of scope) |
| Registration / availability predicate | `registry.ts#TOOL_REGISTRY` :380–429, `#availableToolsForState` :498–517, `#providerVisibleTools` :520–522; `dispatcher.ts:966–979` |
| Handler | `machinery.ts:190–303, 851–882, 894–1424, 1437–1503`; `coop-system.ts:402–515` |
| Engine mutation | `scheduled` :1160–1164; `ledger` :1317–1329 / :480–492; `reputation` :1392–1406 / :1477–1492; no inventory write on hauling |
| Scheduler/Night caller | `tick.ts#runTick` :80–104 → `labor-system.ts#runNightDomainPasses` :582–614 → `coop-system.ts#settleDueContractorBookings` :402–515 |
| Persisted state + invariants | `scheduled`, `ledger`, `reputation`, `finance.cashCents`; `invariants.ts:699–700, 831, 942` |
| Observation / alert | `observe.ts#buildObservation` :1713–1828; `observe-views.ts:2360–2384`; notices `coop-system.ts:417–511` |
| Ledger / NAV settlement | `postLedgerEntry` once per hire/cancel; `scoring.ts#scoreFarmRun` :813 with NAV breakdown :506–508 and `outstandingObligationsCents` :1015–1027 |
| Evidence class | source-verified / committed-artifact; runtime-probed: none |

**Conclusion.** Technical support is partial and economically the service is source-verifiably mispriced by default. No claim about a completed 365-day seed run, seed profitability, or dispatcher success is made.
