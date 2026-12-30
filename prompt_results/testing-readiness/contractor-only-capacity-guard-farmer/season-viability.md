# Fixed-seed season viability

Seed `1`, 40-acre starting field, zero owned machines. Evidence classes:
`runtime-probed` for enumerated quotes/yield, `source-verified` for the cost
basis, `doc-verified` for the published rate curve.

## Verdict

**Not viable as shipped.** The season cannot be planted on a zero-machine farm
(`plant_field` → `NO_CAPABLE_EQUIPMENT` even with a booked plant window; see
[capacity-reputation-deadend.md](capacity-reputation-deadend.md)). Therefore no
crop revenue can be earned and the farm cannot clear contractor quotes in a real
season run.

## Conditional budget (if planting were possible)

Enumerated with `contractorWeekQuote` + `contractorAdjustedRemainingPct` at
seed 1, score 50, no bookings, for a 40-acre field (`crewDays = ceil(40/10) = 4`):

| Service | week | pool crew-days | seeded booked | remaining % | quoted ¢/ac | available crew-days | 40-ac cost ¢ |
|---|---|---|---|---|---|---|---|
| `till` (week 5) | 5 | 26 | 23 | 11.54 | 5440 | 3 | 217,600 |
| `plant` (week 7) | 7 | 30 | 19 | 36.67 | 5130 | 11 | 205,200 |
| `spraying` (week 16) | 16 | 44 | 43 | 2.27 | 2190 | **0** | 87,600 |
| `combine_harvest` (week 30) | 30 | 26 | 15 | 42.31 | 5250 | 11 | 210,000 |

- Total contractor cost across the four passes: **720,400¢ ($7,204)** — before
  seed (~13,400¢) and crop-protection product.
- Probe harvest yield on the mature 150 bu/ac stand at seed 1/40 ac: **7,397 bu**.
  Corn reference price 460¢/bu → **3,402,620¢ ($34,026)** gross.
- So the quote prices are comfortably covered by a corn crop **provided the crop
  can be planted** — the blocker is mechanical (missing contractor execution
  seam), not economic.

## Capacity crunches the agent must route around

- `till` in week 5 has 3 available crew-days (< 4 needed for 40 acres), so the
  booking is refused and the agent must shift week.
- `spraying` in the peak week 16 has 0 available crew-days for 40 acres — the
  agent must book outside the peak (the seeded NPC demand consumes 43 of 44
  crew-days).
- These are the intended capacity-guard behaviours and are deterministic at
  seed 1.

## Reputation and cancellation effects on a run

- Starting contractor score 50 (`neutral`); every immediate hire adds +2;
  every cancellation subtracts 3 and forfeits 25% of the locked cost.
- A cancelled 140,000¢ combine booking costs 35,000¢ and drops standing; this
  can be repeated only on new bookings (a second cancel of the same id is
  `UNKNOWN_BOOKING`).
- Rising reputation raises available crew-days (11 → 9 at score 10 for
  `combine_harvest` week 0), so a farmer who constantly cancels loses booking
  headroom.
