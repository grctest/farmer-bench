# Stage 7 — Profit and 365-day outcome

Goal: decide whether the recorded 365-day year rewards a coordinated harvest and
punishes starved combines, overlapping crews, late cancellations and straw
mistakes through real yield/cost effects; separate technical support from
persona economics; and assess a second harvest cycle.

Evidence: **source-verified** (no runtime probe executed). Provenance as
recorded in [README.md](README.md).

## What the simulation actually prices

| Persona decision | Real consequence in current source | Rewards / punishes? |
|---|---|---|
| Assign a grain cart with adequate capacity | `starvationRisk` is stored; a medium alert appears only when `risk > 0.5`; no scheduler, yield, loss, fuel or cost reads it | **No production effect.** A starved combine is not penalised and a well-fed combine is not rewarded (`HL-01`) |
| Starve the combine (small cart) | alert `harvestlog:<id>` in observation + `status`; no throughput or yield debit | **Not punished** beyond an advisory alert |
| Book non-overlapping custom crew windows | overlap refused (`SLOT_FULL`); a crew is required by the whole-field `harvest_field` path and the contractor-combine path for pumpkin, cut_flowers, sunflower_flowers (zoned path not gated); costs `max(45000×days, 12000/48000/32000 × acres)` | **Cost with a gate**, not a yield reward; the booked value is only realised for hand-harvest crops |
| Overlapping crew windows | impossible through the tool (refused at booking); the low `crew-overlap` alert is unreachable in normal use | Not applicable in real play |
| Late cancellation of a regional booking | `cancel_contractor_booking`: 25% forfeiture + −3 contractor standing; a lapsed booking (7 days late, missed window, or 3 cash-short deferrals) forfeits 25% + −3 standing | **Punished** (regional path) |
| Late cancellation of a custom crew | no cancel/expire path at all; the record persists forever | Not priced |
| Straw fate mistake | `strawFate` is never read; `bale_straw` and harvest straw recovery ignore it | **Not punished and not rewarded** (`HL-02`) |
| Coordinate to avoid starvation | no measurable benefit vs doing nothing | **No edge** |

## 365-day year / terminal state (source analysis)

- The phase clock is `morning → afternoon → evening → night`, day 1..365, then
  `yearIndex + 1, day 1` (`src/farmbench/engine/clock.ts#advanceClock`). A
  365-day horizon has 1,460 ticks; none of the harvest-logistics records are
  reset on rollover (`extendedSystems` is carried).
- Terminal ledger/NAV: all crew/contractor costs are real cash outflows
  (`finance.cashCents` and ledger `contractor_expense`), so they lower NAV and
  profit; there is no offsetting harvest-logistics revenue or yield because
  carts/straw have no caller. `scoreFarmRun` → `computeNav` sees those costs
  through cash/inventory; it never sees `harvestLogistics` directly.
- Terminal scheduler/invariants: the harvest-logistics invariants
  (`assertHarvestLogisticsState`, `assertStateInvariants`) are consistent for
  well-formed records; but the records cannot be pruned and the 8/12 caps are
  reached permanently. A full season of coordinated harvests will hit the caps
  and cannot clear them.
- Terminal inventory: harvest lots are produced by the ordinary
  `applyCropWorkOrderCompletion` path; carts and straw fate do not change lot
  quantity, quality, moisture, residue or value.

## Second harvest cycle

- The `harvestLogistics` records are not year-scoped or consumed. A custom crew
  booked in year 0 remains in `crews` in year 1 and still matches
  `day ∈ [startDay, startDay+days)` on the same calendar day of the next year;
  a cart assignment remains forever. Neither counts down, so year 2 can only
  reuse stale records or hit `RECORD_CAP_EXCEEDED`.
- This makes the "second cycle" neither clean nor economically meaningful:
  the flat crew can gate harvests for free next year, and the cart records
  still do nothing.
- The regional contractor path does reset correctly: bookings are dated with
  `dueYearIndex`, settled by absolute day (`yearIndex * 365 + day`), and removed
  from `scheduled`; next year starts with a fresh weekly pool (seeded by
  `yearIndex`).

## Profit conclusion

**Technical support: partial.** Some plumbing is live and observable; the two
coordination levers the persona exists for are absent, and the crew gate has
bypass and double-charge defects.

**Persona economics: not demonstrated; no source mechanism exists for the
persona's edge.** A 365-day run that "coordinates harvests" through carts and
straw fate ends with exactly the same yield and cost as one that ignores them,
while any custom-crew booking is pure cost. Therefore the persona cannot be
profitable *through coordination* on the current source. This is a source
conclusion; no runtime outcome is claimed, and generic reference-farm
profitability (or seed-1 reference output) does not establish this persona's
economics.

## Gate results

- **Exposed / Reachable:** pass for the exposed tools.
- **Executed:** partial — records and one gate are live; cart/straw are not.
- **Effective:** fail for the persona's stated edge; partial for regional
  contractor work.
- **Observable / recoverable:** partial (alerts and status; no cancel/clear for
  custom crew).
- **Settled / durable:** partial (ledger settlement is consistent; no prune; no
  year scoping).
- **Repeatable / economical:** fail (caps + stale cross-year records; no yield
  upside).

## Evidence matrix

| Prompt question | Result | Class |
|---|---|---|
| Rewards coordinated harvests? | **no** — carts/straw have no effect; crew fees are pure cost | source-verified |
| Punishes starved combines? | **no** — alert only | source-verified |
| Punishes overlapping crews? | booking refuses overlap, so the state cannot occur; alert unreachable | source-verified |
| Punishes late cancellations? | regional path yes (−3 standing, 25% forfeit); flat crew path no | source-verified |
| Punishes straw mistakes? | **no** | source-verified |
| Second cycle works? | no for logistics records (stale + capped); yes for regional pool (year-scoped) | source-verified |
| Terminal invariants/NAV | source-consistent; records have no NAV entry; caps not recoverable | source-verified |
| Fixed-seed 365-day dispatch probe | **not run** (not authorised) | n/a |

## Stage verdict

**Not functional for the persona's coordination strategy; technically partial.**
Findings: **HL-01, HL-02, HL-03, HL-04, HL-05 (High)**; **HL-06, HL-07, HL-08,
HL-09 (Medium)**; **HL-10 (Low)**.

---

## Implementation update (2026-12-31)

This stage's verdict is the pre-remediation record. The persona's coordination levers now change simulation outcomes: cart starvation prices the settled lot and is recorded on the harvest summary (HL-01), and straw fate changes residue, bale inventory and organic nutrient return (HL-02); crew bookings are year-scoped and consumed (HL-04). No fixed-seed 365-day dispatcher probe was run, so no year-end profit figure is claimed.
