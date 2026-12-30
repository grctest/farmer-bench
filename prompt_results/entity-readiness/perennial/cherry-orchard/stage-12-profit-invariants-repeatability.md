# Stage 12 — Profit, invariants and repeatability

**Stage verdict:** partial (source-verified). Technical loop is complete and
single-posting; the fixed-seed 365-day run cannot monetise cherry (CH-01) and
the block is unaffordable on the shipped opening (CH-02). Runtime not probed.

## Fixed-seed 365-day year (source walk-through, not executed)

Seed `1`, ruleset `realism_v1`, standard opening (`F-001` 40 ac,
10,000,000¢ cash, 5,000,000¢ line), horizon 365 days (one crop year).

1. `establish_perennial_block` — refused on the shipped opening for any cherry
   block (`INSUFFICIENT_FUNDS`, CH-02). On a 1-acre test field it would debit
   `equipment`/credit `cash` 2,000,000¢ and add a `PERENNIAL-<field>` structure
   at condition 100.
2. `prune_perennial_block` — accepted during day 1–65 or 355–365 (season 0),
   debit 26,000¢/ac; otherwise the ×0.85 factor is armed.
3. `thin_perennial_fruit` — accepted during day 105–165, debit 28,000¢/ac;
   omission is currently consequence-free (CH-03).
4. `harvest_perennial_block` — `NOT_BEARING` at every tick: `yearIndex = 0`,
   `age = 1 < 5`.
5. `sell_perennial_fruit` — no lot exists, so `NO_SUCH_LOT`.
6. `remove_perennial_block` — allowed; credits the carried structure resale
   (about 94% after 12 monthly wear ticks, CH-06), removes the block, leaves a
   `fieldHistory` row.
7. NAV: establishment moves cash → structure (holding NAV ~neutral at day 0);
   monthly wear reduces the structure ~6% per year; removal returns the carried
   resale as cash.

## Multi-year bearing sequence (source arithmetic)

| Crop year | age | Base factor | Expected grade at full care | Notes |
|---|---|---|---|---|
| 0 (365 days, `yearIndex=0`) | 1 | 0.383 | — | no harvest (`NOT_BEARING`) |
| 1 (`yearIndex=1`) | 2 | 0.517 | — | no harvest |
| 2 | 3 | 0.650 | — | no harvest |
| 3 | 4 | 0.783 | — | no harvest |
| 4 (day 1,461+) | 5 | 0.917 × noise (0.97–1.0) → 0.889–0.917 | US No. 1 | first harvest; ≈ 8,890–9,170 lb/ac; value ≈ 800,100–825,300¢/ac |
| 5+ | 6+ | 0.25 + age/7.5 (clamped 1.2) | US No. 1 | biennial ×0.9 when last harvest score > mean |

Establishment 2,000,000¢/ac; per-acre bearing gross at profile = 10,000 × 90 =
900,000¢/ac; `paybackYears = ceil(2,000,000 / 900,000) = 3` and
`paybackBeyondHorizon = 3 > 1`. Total cash tied up by the first bearing year
(5 years of prune + thin at 54,000¢/ac/yr) is about 2,270,000¢/ac before the
first ~800k–825k¢/ac sale — a multi-year capital play, not a one-season
enterprise.

## Invariants

`assertStateInvariants` runs the `crop animal care` domain
(`assertCropAnimalCareState`, `src/farmbench/engine/state/invariants-extra.ts`),
which validates for a block: published `cropId`, published `trainingSystem`,
`establishedDay` in 1..365, `cropLoadPct` in 0..100, `yieldHistory` length ≤ 4
and scores 0..1. Gaps (CH-12): duplicate/unsorted years, boolean `advisory` /
`skipped`, non-integer load, `frostInjuryPct` bounds, `lastFrostInjuryYearIndex`,
`lastPruneSeasonStartYear`.

## Repeatability

- The block persists in `state.fields[].perennialBlock` across ticks, days and
  year boundaries, with age derived from `establishedYearIndex` and care stamps
  persisted (wrap-safe prune season, per-year thin).
- A second establishment is refused while the block exists, and in the year of
  a removal or a harvest.
- A second harvest in a year is refused by both field and block guards.
- Removal leaves a bounded `fieldHistory` row (disease pressure) that the next
  replant's `orchardReplantSuccessorPressure` consumes (currently always 0 while
  disease has no writer — CH-04).
- No Night/scheduler work-order path exists for block care, so there is no
  activation queue to stall; all actions are synchronous and idempotent.

## Technical support vs economic viability

- **Technical support:** partial. The engine loop is implemented end to end and
  is caller-proof on the money path; the open gaps are the reachability of
  establishment at the opening (CH-02), the inert thin/disease/chill mechanics
  (CH-03/04/05), and the NAV disclosure (CH-06).
- **Economic viability:** not viable inside a single 365-day scored run — by
  design (CH-01). This is reported honestly by the block card, status, profiles
  and payback alert. One seed does not establish multi-year profitability; the
  per-acre arithmetic above is derived from the published profile, not from a
  run.
