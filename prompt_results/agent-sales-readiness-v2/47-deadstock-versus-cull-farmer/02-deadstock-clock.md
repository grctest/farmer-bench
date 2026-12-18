# Stage 2 — Deadstock clock

**Verdict: Partial.**
`deadStockDeadlineHours` is not a cosmetic helper: it has five live consumers and the numbers it
returns feed real cash postings. But the five consumers do not agree on the severity input or on
which death starts the clock, so the same carcass can be judged compliant in one path and overdue
in another, and a fresh death can mask an old one.

## What the docs promise

- `lat.md/environmental-systems.md#Waste handling`: "dead stock gets a severity-scaled
  `deadStockDeadlineHours`"; the deadline is part of the scheduled obligation with penalties.
- `lat.md/livestock-systems.md#Welfare and husbandry` (`#Disposal compounding and pen recovery
  actions`): "Compounding is gated by the `enableDisposalCompounding` run flag ... (off uses the
  flat dispose path); the Night tick publishes the would-be charge through
  `disposalCompoundingPreview` and charges only unsettled death movements".
- The doc comment on `deadStockConditionSeverity` (`src/farmbench/engine/waste-system.ts:355-360`)
  says severity is "derived from the herd's health and disease at death".

## What the code does

`deadStockDeadlineHours(conditionSeverity)` (`waste-system.ts:379`) returns
`round(24 + 48 * severity)`, i.e. 24 h at severity 0 and 72 h at 1. `deadStockCompliance`
(`waste-system.ts:392`) is the `hoursElapsed <= deadline` predicate. Five call sites use them:

| # | Site | Severity source | Death that starts the clock | Enforcement |
|---|---|---|---|---|
| 1 | `husbandry_task task:dispose` → `disposalClock` (`animal-care.ts:703-707` → `livestock-husbandry.ts:1446-1506`) | fixed 0.5 (no health/disease passed) | outstanding death, pairing | 15,000 c late fine |
| 2 | `advanceWasteNightTick` (`waste-system.ts:679-755`) | fixed 0.5 (`:689`) | **oldest death including already-disposed ones** (`:690-706`) | 22,000 c duty when sampled |
| 3 | `advanceDisposalCompounding` → `staleDisposalClock` (`livestock-husbandry.ts:1548-1580`) | **live** health+disease (`:1568-1571`) | **newest outstanding death** (`Math.max`, `:1562`) | geometric fine, complaint, outbreak |
| 4 | `deadStockDisposalGate` (`predation.ts:824-865`) | live health only (`:833-836`) | oldest remaining death | `DEAD_STOCK_OVERDUE` notice |
| 5 | `observe-views.ts:1589-1620` | live health+disease | **latest death** | orientation only |

`pairedDisposalClear` (`src/farmbench/engine/care.ts:724-743`) matches each death with a disposal
ordinal **strictly greater** than it (`findIndex((ordinal) => ordinal > death)`).

## What works

- The function is live and bounded: 24–72 h, `RangeError` on out-of-range severity, no NaN path.
- Its severity is not caller-controlled at any settlement site: health/disease come from herd
  state.
- The compounding clock posts a real charge through `payOrAccrue`
  (`livestock-husbandry.ts:1693-1708`), moves neighbour standing
  (`recordNeighbourComplaint`, `:1709-1713`), and can seed an enteric outbreak on the
  `disposal.avian` stream (`:1714-1742`).
- The late-disposal fine is posted to `losses` (`animal-care.ts:753-759`).

## What is broken or missing for an AI agent

1. **Severity is read from the present herd, not at death** (`staleDisposalClock`,
   `livestock-husbandry.ts:1568-1571`; `observe-views.ts:1601-1604`). A herd that recovers after a
   diseased death gets the 24 h end retroactively; a herd that sickens later gets 72 h for an old
   clean death. The doc comment claims "at death". Live-caller chain:
   `disposalCompoundingNight` (`lifecycle-night.ts:42-47`) → `advanceDisposalCompounding` →
   `staleDisposalClock` → `deadStockConditionSeverity`.
2. **The compounding clock keys off the newest outstanding death** (`Math.max` at
   `livestock-husbandry.ts:1562`). One fresh death makes `deadStockCompliance` true and returns
   `null`, so an older carcass stops compounding entirely. This under-enforces the deadline.
3. **The waste-inspection clock keys off the oldest death, disposed or not** (`waste-system.ts:690-706`).
   If the oldest carcass was already disposed but a newer one was not, the path still computes
   lateness from the oldest and can charge the 22,000 c `dead_stock` duty for a carcass that is
   not overdue. It also ignores the herd's real severity by hard-coding 0.5 (`:689`).
4. **Same-day disposal never clears the pairing** (`care.ts:735`, strict `>`). The disposal the
   agent naturally performs on the day of death has the same ordinal as the death, so
   `staleDisposalClock` and `disposalClock` still treat it as outstanding; compounding can start
   two days later even though the observation says `disposed: true`
   (`observe-views.ts:1597-1600` uses `>=`).
5. **Multiple deaths need multiple days of disposal.** One `dispose` call removes *all* dead
   individual rows (`animal-care.ts:775-789`) but records *one* care ordinal; the pairing needs one
   ordinal per death. `recordCareTask` also dedupes a second `dispose` on the same crop day
   (`care.ts:515-532`), so several same-day deaths cannot all be cleared that day even by paying
   again.
6. **`enableDisposalCompounding` gates nothing.**
   `src/farmbench/engine/livestock-husbandry.ts` declares the flag (`:48`) and
   `src/farmbench/engine/state/invariants-extra.ts:2738-2743` validates it, but
   `disposalCompoundingNight` (`lifecycle-night.ts:42-47`) calls `advanceDisposalCompounding`
   unconditionally and the function never reads the flag. The doc-stated "off uses the flat dispose
   path" does not exist.
7. **Phase is ignored.** Death ordinals are day-granular and `hoursElapsed = days * 24`, so the
   published 24–72 h window is really a 1–3 day window: a death late in the day is treated as a
   full day old at the next day boundary, so the window can lapse early; the phase is never
   consulted.

## Fixes

- Persist severity **on the death movement** (`MovementState` already has a free-form note; add
  `conditionSeverityAtDeath`), or at least read `deadStockConditionSeverity` from the herd snapshot
  stamped at death, and make every consumer take it from there.
- Replace `Math.max(...outstandingOrdinals)` with `Math.min(...)` in `staleDisposalClock`
  (`livestock-husbandry.ts:1562`), and replace the oldest-of-all-deaths loop in
  `advanceWasteNightTick` (`waste-system.ts:690-706`) with the same `pairedDisposalClear`
  remaining-death set.
- Change `pairedDisposalClear` (`care.ts:735`) to pair a same-day disposal (`ordinal >= death`)
  while keeping one-to-one consumption, and add a unit contract in `lat.md/tests` later.
- Record one `dispose` care ordinal per carcass: either loop the record inside the handler or
  key disposals by death movement id. The handler already has the death ordinals.
- Wire the flag: in `disposalCompoundingNight`, skip `advanceDisposalCompounding` unless
  `state.extendedSystems?.enableDisposalCompounding === true` (and update the opening/default
  policy deliberately), or delete the flag and the doc claim.
- Convert ordinals to ticks (`clockAtTick`) if hour resolution is intended; otherwise document
  the day-granularity explicitly.
- Add one shared helper `deadstockOutstandingForHerd(herd, clock)` returning `{oldestOrdinal,
  outstandingCount, deadlineHours, hoursElapsed, overdue}` and make all five call sites use it.

## Evidence ledger

| Claim | Evidence | Label |
|---|---|---|
| Deadline is 24–72 h by severity | `waste-system.ts:379-389` | source-verified |
| Five consumers disagree | `animal-care.ts:703-707`; `waste-system.ts:689-706`; `livestock-husbandry.ts:1562-1573`; `predation.ts:833-857`; `observe-views.ts:1601-1614` | source-verified |
| Same-day dispose does not pair | `care.ts:724-743` | source-verified |
| Compounding flag unread | `livestock-husbandry.ts:48`; `invariants-extra.ts:2738-2743`; `lifecycle-night.ts:42-47` | source-verified |
| Compounding charges/moves standing/seeds disease | `livestock-husbandry.ts:1658-1772` | source-verified |
