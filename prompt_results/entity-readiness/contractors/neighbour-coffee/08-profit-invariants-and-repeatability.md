# Stage 8 — Profit, invariants and repeatability

Reconcile a fixed-seed year of `neighbour_coffee` reads through owner-hours and
the decisions changed, repeat a second season to prove lag and persistence, and
report technical support and economics separately.

Fixed framing (recorded in README): seed `nc-audit-2026`, default ruleset,
`buildStartingState(catalog)` opening scenario, 365-day horizon, `yearIndex 0`,
4 phases/day. Evidence class: **source-verified** arithmetic only — no runtime
probe was run.

## Result

- **Technical support: Partially functional.** The loop persists and repeats,
  but a 365-day daily-read schedule cannot complete because the owner-hour
  counter never resets (`NC-04`); the same counter also blocks year 2.
- **Economics: Not verifiable.** No runtime probe, no per-read outcome
  tracking, and the only settlement path is a ±100 bps capped price/basis effect
  (`NC-01`) whose realized direction is not the published accuracy (`NC-07`).

## Fixed-seed year arithmetic (source-derived)

A single `neighbour_coffee` read on day D:

- `costCents = 0` → no ledger entry, cash unchanged.
- `ownerHours = 0.25` → `wellbeing.workedHoursToday += 0.25`,
  `infoNetwork.adviceOwnerHoursToday += 0.25`.
- `lagDays = 1` → market topics stage `dueAt = D+1`; the signal arrives on day
  D+2 morning in the live tick (`NC-08`) and expires at D+4.
- Daily schedule: after **64 reads** (16.0 aggregated owner-hours) the guard
  `workedHoursToday + 0.25 > 16` rejects every further read with `NO_OPERATOR`
  for the remainder of the 365-day season and into the next year, because no
  code path resets `infoNetwork.adviceOwnerHoursToday`.

| Quantity | 1 read/day, 365 days | As implemented |
|---|---|---|
| Cash spent | 0¢ | 0¢ (no ledger entries) |
| Owner-hours | 91.25 h | counter accumulates to 16.0 h at read 64, then all reads blocked |
| Reads that succeed | 365 | ≤ 64 |
| Delivered signals | 365 (market topics) | ≤ 64 |

## Decisions actually changed

| Topic | Consumer | Effect |
|---|---|---|
| `price` | `sell_spot` (E phase) via `adviceSalePriceMultiplier` | engine quote shifted by at most `ADVICE_SALE_PRICE_CAP_BPS = 100` bps; memo `signal=<ref> topic=price value=...±...` |
| `basis` | `sign_marketing_contract` via `adviceBasisLockDecision` | value clamped to `FORWARD_TERM_BANDS.basisMaxAbsCentsPerBu` and scaled by `accuracy` |
| `hta` | `adviceHtaDecision` | multiplier capped by the same 100 bps |
| `yield`, `options`, `supply_shock`, `buyer_reputation` | none | advisory only; persisted read and observation, no settlement gate |
| `weather`, `heat`, `cold`, `storm`, `frost`, `equipment` | none for `neighbour_coffee` | never staged (`NC-09`), read persisted, `decisionUsable: false` |

(Only `price` is exercised by `sell_spot`; `basis`/`hta` rails accept any
`PriceSignal` source, so a low-accuracy `neighbour_coffee` signal can price a
contract term inside the same caps. This is a scope note, not a money-mint, as
the caps and accuracy weighting apply.)

## Invariants and durability

- `assertAdviceState` runs on every committed call and verifies caps, unique
  keys, pending composite identity, delivered-signal shape and non-negative
  counters. The monotonically growing `adviceOwnerHoursToday` is legal state
  (only `>= 0` checked), so the loop block is silent — no invariant fires.
- Reads survive the tick; expired reads remain listed by `adviceAlerts` and
  produce a stale-advice alert naming `get_advice`.
- A second season inherits the un-reset `adviceOwnerHoursToday` and therefore
  inherits `NC-04`; no code resets it at the year boundary either.

## Determinism note

The noise draw is keyed by `rngPhaseCoordinate(yearIndex, phase, 'advice',
sourceId)` (`info-advice.ts` ~line 628) while the dedupe/read key is per
day only. The same source/topic/day therefore yields a different value if
requested in a different phase. Recorded as `NC-13` (Low); it does not break
the loop but weakens "fixed seed ⇒ fixed value" reproducibility unless the
phase is fixed too.

## Economics (source-only assessment)

- Expected effect per delivered `price` signal ≤ 100 bps of the sale value.
  With `accuracy = 0.55` treated as a direction hit rate, an unbiased 50/50
  band gives an expected edge of ~0.10 × 1% = 0.1% of sale value per sale; but
  `NC-07` shows the realized direction is ~66% above truth regardless of
  accuracy, and the band is not calibrated, so the true expected edge is
  unknown.
- Owner-hours are not priced in the ledger, and no per-read realized-outcome
  record is written (the `outcomeToDate` projection only matches a
  `forecast` with the same topic/subject — none is produced for a bare
  `neighbour_coffee` read).
- Therefore **economic viability cannot be established from source** (`NC-03`).

## Findings

- `NC-04` (High) — season and year-2 reads blocked at 64 reads.
- `NC-07` (High) — accuracy does not bound realized direction.
- `NC-01` (Medium) — 100 bps cap bounds decision value.
- `NC-03` (Medium) — economics unverifiable / no realized-outcome record.
- `NC-13` (Low) — phase-keyed noise vs day-keyed dedupe.
