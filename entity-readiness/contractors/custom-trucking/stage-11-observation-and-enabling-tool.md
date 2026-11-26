# Stage 11 — Observation and the next enabling tool

**Claim scope.** Verify `buildObservation`/`runTick` disclose 8-week quotes, booked share, remaining crew-days, booked week/field, locked cost, recorded-only semantics, external-labor allowance, and alerts naming the next action. All **source-verified**; runtime not re-probed.

## Evidence matrix

| Claim | Source symbols (file:line) | Evidence class | Result |
|---|---|---|---|
| External labor allowance disclosed | `observe.ts:1749` `allowExternalLabor: externalLaborAllowed(state)` (`labour-management.ts:128–130`) | source-verified | pass |
| Bookings disclosed with due day and locked cost | `observe.ts#Observation.contractor:1504–1513`; `observe-views.ts:2372–2384` (id, dueDay, dueYearIndex, amountCents) | source-verified | pass |
| 8-week quotes / booked share / remaining crew-days in observation | Not present in `Observation.contractor` (`:1504–1513`) or `contractor` view (`:2372–2384`); only on-demand tools `get_machinery_status` (`:206–233`) and `get_contractor_market` (`:856–869`) | source-verified | **fail (CT-06)** |
| Booked week/field, crew-days, service and recorded-only flag in observation | Not present; booking seam persists `productId`/`supplierId`/`quantity` (`machinery.ts:1149–1159`) but view omits them; no `recordedOnly` marker (CT-12) | source-verified | **fail (CT-06, CT-12)** |
| Alerts name the next action | Generic `profit-opportunities.ts#custom_capacity:296–301` names `hire_contractor` with "requires cash and an available contractor week"; no contractor-specific notice names `schedule_delivery`/`haul_load`, rebooking, quote floor or cancellation (observe-alerts has no contractor branch) | source-verified | **fail (CT-06)** |
| Notice volume/severity and enabling tools are capped and preserved | `observe.ts:1731–1745` opportunities with `enablingTool`, notices capped (`:1756–1759`); `remediation-state.md#Agent observability` (committed design) | source-verified / committed-artifact | pass generally, not trucking-specific |
| Phase-lock / rejection codes disclosed | `dispatcher.ts:1014–1035` `PHASE_NOT_ALLOWED` with `phase`; `registry.ts` phase views; `observe.ts` phase-lock `lockedUntilPhase` per design | source-verified | pass |

## Full trace

- **Public tool/action + exact schema.** `get_observation` (read-only, `observeToolEntries`), `get_machinery_status`, `get_contractor_market`, `get_competitors`, `get_shared_market`. All are `get_*` and provider-visible via `registry.ts#providerVisibleTools:520–522`.
- **Registration/availability predicate.** Observability tools are phase `'*'`; no trucking-specific availability predicate exists.
- **Handler.** `buildObservation` composes a `tail` object including `contractor` (`observe.ts:1713`) from `observe-views.ts#contractorObservation` (`:2372–2384`) and adds `allowExternalLabor` (`:1749`), `reputation` (`:1710`), `opportunities` (`:1731–1745`), `notices` (`:1756–1759`), `workOrderIds` (`:1760`), `cashFlow`/`pendingInputs` (`:1761–1762`). No trucking alert generator exists in `observe-alerts.ts`.
- **Engine mutation.** None; observation is a read.
- **Scheduler/Night caller.** `buildObservation` runs as a reporting pass in `runTick` (`tick.ts:26–43`, with `observation` reserved) and is rebuilt per dispatcher round (`tools.md#Observations`).
- **Persisted state + invariants.** Reads `state.scheduled` contractor items, `state.competitors`, `state.reputation` and `state.runConfig`; all validated by their respective invariant modules (`invariants.ts`, `invariants-community.ts`, `invariants-advanced-systems.ts`).
- **Observation/alert.** The contract-specific fields that are actually present: `contractor.bookings[]` (id/dueDay/dueYearIndex/amountCents), `npcContractorCapacityPct`, `allowExternalLabor`, generic `custom_capacity` opportunity. Missing: quotes, booked share, crew-days, service/field, recorded-only flag, next enabling tool.
- **Ledger/NAV settlement.** Observation exposes `finance.cashCents` and NAV (`observe.ts:1763–1769`) derived from ledger; no separate settlement.
- **Evidence class:** source-verified; `remediation-state.md` is a committed-artifact describing generic observability, not proof of trucking disclosure.

## Gates

- **Exposed:** pass.
- **Reachable:** pass — observations are built every round.
- **Executed:** pass — `buildObservation` has live callers.
- **Effective:** partial — cash, bookings and external-labor flag are real, but the decision-critical trucking fields are absent from the default view (CT-06).
- **Observable+recoverable:** **fail** — an agent cannot learn from observation that trucking is recorded-only or that `schedule_delivery`/`haul_load` is the next enabling tool; on-demand tools partially compensate (CT-06, CT-09).
- **Settled+durable:** pass for booking visibility; no persisted recorded-only marker (CT-12).
- **Repeatable+economical:** not verifiable.

Findings: CT-06, CT-09, CT-12.
