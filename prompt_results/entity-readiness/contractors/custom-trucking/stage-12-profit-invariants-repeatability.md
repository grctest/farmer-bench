# Stage 12 — Profit, invariants and repeatability

**Claim scope.** Reconcile a fixed-seed 365-day season through quote, booking, penalty/honour, locked cost, real freight and NAV; repeat to prove pool reseeding, standing and quote history persist; prove guard paths fail safely; report technical support and economic viability separately. All **source-verified** arithmetic; runtime not re-probed, so no profitability claim is made.

## Evidence matrix

| Claim | Source symbols (file:line) | Evidence class | Result |
|---|---|---|---|
| Horizon is 365 days / 1460 ticks and seizes at the boundary | `dispatcher.ts#invokeToolCore:1198–1222` horizon guard; `clock.ts#PHASE_WINDOWS` (4 phases/day per `simulation.md`); `tick.ts#runTick:80–106` | source-verified | pass |
| Peak week 31 falls inside the horizon | Week 31 → days 218–224 by `floor((day-1)/7)` (`machinery.ts:205`, `:855`, `:1091`) | source-verified | pass (arithmetic) |
| Pool reseeds deterministically each week from the seed | `contractor-capacity.ts#contractorPoolCrewDays:90–107` uses `uniform(seed,'contractors', weekIndex*7, phaseCoordinate(...),0)` (`:98–104`); RNG streams documented in `simulation.md#Determinism` | source-verified | pass |
| Standing, quotes and bookings persist across ticks/year | Reputation `reputation.ts:142–150`; scheduled bookings survive until settlement `coop-system.ts:409–414`; year rollover `machinery.ts:1131–1134`; `runTick` invariants `tick.ts:102–104` | source-verified | pass |
| Guard paths fail safely | Peak exhaustion `CONTRACTOR_UNAVAILABLE` (`contractor-capacity.ts:312–317`), unknown field (`machinery.ts:994–997`), below quote (`:1115–1129`), booking limit (`:1081–1090`), cancel penalty (`:1450–1475`), stale/deferred bookings (`coop-system.ts:425–478`), CDL gate (`scheduler/index.ts:293–304`) | source-verified | pass except fractional acres (CT-01) and phase dispatch (CT-11) |
| "No phantom delivery" invariant | Hire never calls inventory/sale paths (`machinery.ts:894–1503`, `coop-system.ts:402–515`); Night field effect excludes trucking (`:398`) | source-verified | pass |
| Locked cost settles once and NAV continuity | `coop-system.ts:417–418` notice guard, `:480–492` posting, `:500` removal; `scoring.ts:635`, `:813` | source-verified | partial (CT-10) |
| Economic viability of `trucking` for the persona | No dispatcher probe authorized; source shows 90–225¢/acre default charge (CT-03), extra fuel charge (CT-05), and no credit for a delivery that never occurs | source-verified defects + **not verifiable** economics | **not verifiable** |

## Full trace

- **Public tool/action + exact schema.** Full persona cycle: `get_machinery_status`/`get_contractor_market` (8-week quotes) → `get_shared_market`/`get_competitors` (source context, CT-09) → `hire_contractor` with `service:'trucking'`, real `fieldId`, integer acres and `startDay` → `schedule_delivery` + `haul_load` + `sell_spot` (real delivery) → `cancel_contractor_booking` or Night honour. Schemas as stages 1–11.
- **Registration/availability predicate.** All tools registered once (`registry.ts#TOOL_BY_NAME:432–441`), provider-visible (`:520–522`), phase-filtered (`:452–468`) and state-filtered (`:498–517`); hire/cancel gated by external labor (`tool-codes.ts:95–100`).
- **Handler.** Quote and book handlers as stages 3–5; Night settlement as stage 9; real delivery as stage 6. No handler in the chain writes inventory on a booking.
- **Engine mutation.** Over a season: `scheduled` bookings are added/removed; `ledger` posts `contractor_expense`/`cash` once per booking or cancellation penalty, plus `marketing`/`cash` freight on real delivery; `reputation.contractor` changes by `+2` (immediate only — CT-04) or `−3`; `machinery` condition and `fuel` change on immediate hires (CT-05); real lots move only through `haul_load`/`sell_spot`.
- **Scheduler/Night caller.** `runTick` runs the canonical systems (`tick.ts:26–43`, `:80–106`) with `labor` settling bookings (`labor-system.ts:606–611`) and `scoring` reporting NAV; every tick ends with `assertStateInvariants` (`:102–104`).
- **Persisted state + invariants.** All seams survive tick and year boundaries through immutable state returns and canonical hashing (`remediation-state.md#Canonical state and persistence` is a committed-artifact). Fractional booked cost can violate the integer posting invariant at Night (CT-01).
- **Observation/alert.** `buildObservation` exposes cash/NAV, bookings, notices and opportunities (`observe.ts:1700–1769`); missing trucking-specific quotes and next-step hints (CT-06).
- **Ledger/NAV settlement.** Expense reduces cash once; pending booked cost is excluded from NAV liabilities (CT-10); no receivable from a hire. No runtime NAV delta was measured.
- **Evidence class:** source-verified code paths and arithmetic; **no runtime-probed** result; committed artifacts (README reference baseline, prior audits) are dated evidence only and were not used to establish status.

## Technical-support verdict

**Partially functional.** The service id, registry entries, seeded capacity, rate curve, quote floor, cancellation penalty, reputation factor, Night settlement and guard codes are all live in current source. Blocking and material defects remain: CT-01 (schema-valid fractional acres → Night harness fault), CT-02 (shadow cash-sink path), CT-04 (missing +2 on booked-window honour), CT-05 (hidden machine/fuel charge), CT-06 (no recorded-only/next-tool disclosure), CT-10 (off-NAV liability).

## Economic verdict

**Not verifiable.** No fixed-seed dispatcher probe was authorized, so no season was run and no profitability is claimed. Source-derived defects show the default quote charges one tenth of the published curve (CT-03), a caller may pay more than the quote without gaining capacity (CT-03), the hire adds an unadvertised fuel debit (CT-05), and a pending booked cost is invisible to NAV for weeks (CT-10). Generic reference profitability in `README.md` and `CHANGELOG.md` is a committed-artifact and says nothing about this service.

## Repeatability

Source-level repeatability is supported (deterministic seed streams, unique booking ids via `usedBookingIds` at `machinery.ts:1136–1143`, notice-id settlement guard at `coop-system.ts:417–418`, bounded deferral/expiry at `:425–478`). A second season path would reseed the pool and reuse the persisted score; this is **source-verified**, not runtime-probed. Guard paths fail safely except CT-01/CT-11.

Findings: CT-01, CT-02, CT-03, CT-04, CT-05, CT-06, CT-10, CT-11, CT-17.
