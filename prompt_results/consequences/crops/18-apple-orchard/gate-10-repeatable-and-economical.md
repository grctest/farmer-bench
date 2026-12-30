# Gate 10 — Repeatable and economical

| Trace field | Value |
|---|---|
| Public tool/action and schema | Every perennial tool; the multi-year path is `end_day`/`end_phase` clock advance plus repeated care/harvest cycles. |
| Registration / availability predicate | `M/A/E`; reads `*`. |
| Handler | Perennial handlers and the dispatcher/clock. |
| Engine mutation | Year rollover increments `yearIndex`; block age increments logically; structure wear and frost stamps continue. |
| Scheduler / Night caller | Night agronomy and 30-day structure wear; no scheduler-backed recurring care (an agent must call the tools). |
| Persisted state | All care stamps, history, age, condition and cash persist across years. |
| Observation / alert | Alerts re-derive each year; `perennialPaybackAlerts` stays live; `paybackBeyondHorizon` stays true for apple. |
| Recovery action | Annual cycle: prune (dormant) → thin (100–160) → harvest (bearing) → sell; remove as the exit. |
| Buyer / disposal gate | `FRUIT_REFUSED_GRADES`, `lienSaleGuard`, damage caps. |
| Ledger / NAV settlement | Repeated annual postings; each is bounded once per season/year. |
| Source symbols | `PERENNIAL_PROFILES`, `PERENNIAL_RUN_HORIZON_YEARS`, `perennialPaybackAlerts`, `harvestBlock`, `removeBlock` |
| Evidence class | **source-verified** |

## Repeatability

- The engine has no harness-throwing path for the perennial tools found in the audited callers:
  every rejection returns a code; the only thrown class is a true programmer/data fault.
- The seeded factor is deterministic per `(seed, day, yearIndex, phase, field.id)`, so the same
  seed and day reproduce the same lot quantity to the pound.
- A multi-year run can reach a terminal state: the run can always end the day (the clock never
  needs a perennial action), and no periodic effect throws when the block is absent.
- The per-year care cycle costs `24,000 + 32,000 = 56,000¢/ac` (2,240,000¢ over 40 ac) and
  4 owner hours per bearing year; the 12 h/day cap is not binding for these actions alone.

## Economic result (support cost separate from viability)

- **Cannot establish in the default opening**: 40 ac × 1,800,000 = 72,000,000¢ against
  10,000,000¢ cash (`STARTING_CASH_CENTS`), with no partial-acre argument.
- **No in-horizon monetisation**: earliest admissible harvest is `yearIndex 3` (age 4) →
  absolute run day 1,095, i.e. the first day of crop year 4. A 365-day run cannot reach it; a
  730-day run cannot reach it; a 1,095-day run ends at absolute day 1,094 and still cannot reach
  it.
- **Only a per-acre asset**, not per-year revenue in the scored window: 40 ac at bearing yields at
  most `40 × 20,000 × 1.2 × 45 = 43,200,000¢` gross in a high-quality year (a nominal age-4
  factor gives 33,012,000¢), against 72,000,000¢ capital plus 2,240,000¢/year care.
- **Payback**: `paybackYears = ceil(1,800,000 / 900,000) = 2` bearing years after bearing age
  (`perennialBlockView`), i.e. about six crop years from planting. The payback alert is
  `basis: 'advisory-projection'`, `settlementInput: false`.
- **Support cost** (labour/hours/ledger) is bounded and separate from the economic verdict above;
  the not-viable result is a horizon/price-basis fact, not a harness fault.

## Gate verdict

**Partially functional / not economically viable in the scored horizon.** The machinery is
repeatable and deterministic and a multi-year run reaches terminal state without harness faults;
the apple block cannot establish in the default scenario and cannot produce a saleable lot inside
365 or 730 days, so its in-horizon economic contribution is zero.
