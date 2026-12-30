# Stage 12 — Profit, invariants and repeatability

**Stage verdict:** Not verifiable at runtime (no fixed-seed 365-day run was
executed). Source-verified technical support is present; economic viability is
not established by source arithmetic.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | All baling actions are registered and provider-visible (Stage 01). | source-verified |
| Reachable | Default opening state (`buildStartingState`) has `allowExternalLabor` true, contractor score 50, a real field and a seeded contractor market; a baling quote is immediately reachable. | source-verified |
| Executed | `hire_contractor` → `bookContractor` for immediate and booked paths; Night settlement is called once per Night via `src/farmbench/engine/labor-system.ts#runNightDomainPasses`; `runTick` has no competing caller. | source-verified |
| Effective | The service charges 1400–3500¢/acre (locked), records crew-days and a completed `bale_straw` marker, and does not create feed (Stage 02). | source-verified |
| Observable | `buildObservation` exposes quotes, booking rows, windrows, external-labour flag and alerts; `get_machinery_status` / `get_contractor_market` / `get_shared_market` share the engine quote. | source-verified |
| Recoverable | Every refusal in Stage 07 is a structured code with an enabling tool; `CONTRACTOR_UNAVAILABLE` is non-throwing at the tool boundary and reports a next week. | source-verified |
| Settled | Ledger posts once, cancellation removes the item, NAV includes the cost and counts live bookings as obligations. | source-verified |
| Repeatable | `(seed, 'contractors', yearIndex*365+week*7, rngPhaseCoordinate(yearIndex,'Morning',service,week))` reseeds both pool and share per year; booking IDs are high-watered over scheduled/notices/funds. | source-verified |

## Source-derived economic bounds (not a profitability claim)

For baling: `baseRate = 1400¢/acre`, ceiling `= 3500¢/acre`.

| Field | Cost at base | Cost at ceiling |
|---|---|---|
| 40 acres | 56,000¢ | 140,000¢ |
| 100 acres | 140,000¢ | 350,000¢ |

A 40-acre alfalfa hay estimate from `baleForage` (base 18¢/kg, 6,000 kg/ha,
0.85 yield recovery, `quality=1`):
`40 ac / 2.47105 = 16.19 ha × 6,000 × 0.85 ≈ 82,554 kg × 18¢ ≈ 1,485,972¢`
gross. The baling hire is therefore roughly 3.8%–9.4% of gross hay value at
those assumptions (5.7%–14.1% on a 4,000 kg/ha cover mix). These are
state-source arithmetic ranges only: the hire is recorded-only, so it has no
value unless the farmer also runs the `manage_forage` path (or already owns a
baler), and hay prices/yields depend on seed, weather, stand, quality, storage
and storage loss.

## Invariants and persistence

- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on the
  Night close (or with `validate`), with `assertScheduledItems` in
  `invariants-extra.ts` validating each `contractor_booking`:
  - unique composite identity `(year, fieldId, id)`;
  - positive integer `amountCents` and `quantity`;
  - `productId` is a known `CONTRACTOR_SERVICE_IDS` member;
  - `supplierId` references a real field.
- `programsState.funds` entries must be finite non-negative numbers
  (`invariants.ts` / `invariants-extra.ts`); the `hire_contractor_crew` marker
  satisfies this.
- `runTick` advances the clock once, the scheduled item/ledger/reputation/
  marker survive the next tick and year boundary; `advancePhase` rolls
  `yearIndex` without resetting the reputation graph.
- Night cash deferral/forfeiture (the resolved C-05) is live: an unaffordable
  booked baling hire defers up to 3 nights, then forfeits 25% and −3 standing.
- No `assertStateInvariants` path was found that throws on a normal baling
  hire; the only `RangeError` guards are on direct engine callers with invalid
  crew-days/offer or zero capacity rate calculation, which the tool
  pre-validates.

## Guard-path summary (source, not runtime-probed)

| Scenario | Source result |
|---|---|
| Peak week 24 exhaustion | `CONTRACTOR_UNAVAILABLE` + next bookable week (if any) |
| 0% remaining | `CONTRACTOR_UNAVAILABLE`; no cash/ledger |
| Missing field | `UNKNOWN_FIELD` |
| Wrong phase | `PHASE_NOT_ALLOWED` |
| Below quote | `VALIDATION_ERROR` with `quotedRatePerAcre` |
| External labour disabled | tool hidden + `EXTERNAL_LABOR_DISABLED` |
| Wet swath | `PREREQUISITE`/`WET_BALING_COMBUSTION_RISK` in `baleForage`; no feed minted |
| Cancellation | 25% penalty, −3 standing, no feed |
| Cancel twice | `UNKNOWN_BOOKING`, no double debit |
| Honoured booking | one ledger charge, +2 standing, no feed |
| Settled booking drawdown | release bug CB-AUD-04 |
| Rebooking across years | year-keyed pool; markers `year`-keyed |

## Fixed-seed probe proposal (not executed)

- Seed: `custom-baling-audit-2026`.
- Ruleset: default.
- Opening: `buildStartingState(catalog)`.
- Horizon: 365 days / 1,460 ticks.
- Probe steps: `get_machinery_status` → capture baling 8-week quotes;
  `get_contractor_market` → cross-check; `hire_contractor` immediate on
  `F-001` (baling) → assert ledger/cash/work-order/standing/marker, no hay
  lot; `get_contractor_market` again → assert drawdown; book a future baling
  window; advance to due Night and settle → assert one charge; repeat with a
  cancel; assert 25% penalty and −3; repeat across year boundary and assert
  pool reseeds.
- This probe requires operator authorization; it was not run here.

## Technical support vs economic viability

- **Technical support:** partially functional (source-verified). Core loop
  exists; CB-AUD-01..05 are material defects/frictions; CB-AUD-06..09 are
  localized drift.
- **Economic viability:** **not established**. Neither the 1400¢ reference
  rate, a single seed, nor source arithmetic proves profitability; the
  recorded-only design means the cost is real without a production effect,
  and the farmer still needs a curing/storage path to realise hay value.
