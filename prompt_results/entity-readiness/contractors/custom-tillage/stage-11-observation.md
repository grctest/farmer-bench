# Stage 11 — Observation and the next enabling tool

Stage verdict: **Partially functional**. Observation exposes booking ids/due dates/amounts, external-labour permission, field plans (including `tillageSystem` and residue) and a contractor opportunity; it does not carry the 8-week quote surface, booked share, crew-days, field of a booking, or any no-till/trafficability enabling alert.

Persona: fixed seed `farmbench`, `standard`, conventional field with one future `till` booking, 365-day horizon. Dispatcher probes **not authorized**; runtime **not re-probed**.

## Evidence matrix

| Material claim | Exact source symbol (file:line) | Evidence class |
|---|---|---|
| `buildObservation` contractor block fields | `src/farmbench/engine/observe.ts#Observation.contractor` :1503-1513; `src/farmbench/engine/observe-views.ts` :2372-2384 (`id`, `kind`, `dueDay`, `dueYearIndex`, `amountCents`, `npcContractorCapacityPct`) | source-verified |
| `allowExternalLabor` and crew hint published | `observe.ts#buildObservation` :1749, :1752 | source-verified |
| Field plans incl. `tillageSystem` and residue published in field observation | `observe-views.ts` :1294-1296; `observe.ts` :520 (`readonly tillageSystem?`) | source-verified |
| 8-week quotes are NOT in the observation object | `observe.ts#Observation` :1503-1513 and :1700-1830 (no `quotes` key); only tools `get_machinery_status`/`get_contractor_market` publish them (`src/farmbench/tools/registry/machinery.ts` :221-233, :870-880) | source-verified |
| Opportunity names `hire_contractor` with a prerequisite | `src/farmbench/engine/profit-opportunities.ts#custom_capacity` :296-301 | source-verified |
| `noticeEnablingTool` helper maps notices to tools but no contractor-specific entry | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` (repo-wide search shows no contractor code) | source-verified |
| Rebooking hint is only on the rejection result (`nextAvailableWeek`) | `machinery.ts#hire_contractor` :1104-1108, :1204-1209 | source-verified |
| `runTick` runs the observation pass last | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` :26-43; `#runTick` :99-104 | source-verified |
| Design intent: observation discloses quotes/state and alerts name the next tool | `lat.md/tools.md#Observations` :19-24; `lat.md/tool-plumbing.md` :1-5 | committed-artifact |

## Full trace

- **Public tool/action + exact schema.** `get_machinery_status` (action `status`, phase `*`) and `get_contractor_market` (action `get_contractor_market`, phase `*`) are the only provider-facing surfaces for 8-week quotes; generated closed schemas admit no filter arguments (`input-schema-fallbacks.json`). `get_observation` / observation prompt carry `Observation`. **Evidence: source-verified.**
- **Registration/availability predicate.** Both read tools phase `*` and always visible (`registry.ts#providerVisibleTools` :520-522); `buildObservation` is a reporting pass with no tick-system factory (`tick.ts` :17-19). **Evidence: source-verified.**
- **Handler.** `machinery.ts#get_machinery_status.invoke` :190-233, `#get_contractor_market.invoke` :851-882; `observe.ts#buildObservation` projects `contractor` from `observe-views.ts` :2372-2384. **Evidence: source-verified.**
- **Engine mutation.** None. **Evidence: source-verified.**
- **Scheduler/Night caller.** `runTick` runs all systems then `assertStateInvariants` (`tick.ts` :99-104); the observation slot recomputes the view per phase/round. **Evidence: source-verified.**
- **Persisted state + invariants.** Booking `dueDay`/`amountCents`, field `tillageSystem`/`residueKgHa`, reputation score and `runConfig.allowExternalLabor` are persisted and read here. **Evidence: source-verified.**
- **Observation/alert.** `contractor.bookings[]` omits `service`, `fieldId` (only `supplierId` on the underlying item), `crewDays` and `quotedRatePerAcre`; no 8-week quotes; `custom_capacity` opportunity carries `tool`/`label`/`requires` but no per-week data. No alert names `cancel_contractor_booking`, a no-till plan change, or a trafficability wait. **Evidence: source-verified (CT-11, CT-12).**
- **Ledger/NAV settlement.** No posting from reads. **Evidence: source-verified.**
- **Exact source symbols.** `observe.ts#buildObservation#Observation.contractor`, `observe-views.ts#contractor block`, `observe-alerts.ts#noticeEnablingTool`, `profit-opportunities.ts#custom_capacity`, `machinery.ts#get_machinery_status#get_contractor_market`, `tick.ts#CANONICAL_SYSTEM_ORDER`. **Evidence: source-verified.**

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass | Read tools exist and are visible. |
| Reachable | Pass | Callable in all phases. |
| Executed | Pass | Both read handlers are live. |
| Effective | Partial | Quotes absent from the main observation object (CT-12). |
| Observable/recoverable | Fail | No next-enabling-tool alert; booking detail incomplete (CT-11). |
| Settled/durable | N/A | Reads only. |
| Repeatable/economical | Not verifiable | No authorized probe. |

Findings: CT-05, CT-11, CT-12, CT-13, CT-15 (see [findings-and-fixes.md](findings-and-fixes.md)).
