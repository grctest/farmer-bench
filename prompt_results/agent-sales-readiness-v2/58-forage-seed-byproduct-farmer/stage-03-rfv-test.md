# Stage 3 - RFV test

Does a tested RFV actually change the quote, or is the test an advisory notice?

## Gate verdict

**Fully functional**, with one defect: only the oldest resolved test ever applies.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Test cost / cap | `FORAGE_TEST_COST_CENTS` 4500, `MAX_FORAGE_TESTS` 24 | `src/farmbench/engine/forage.ts:202`, cited by `lat.md/livestock-systems.md:227` | source-verified |
| Turnaround | 3 days | `src/farmbench/engine/forage-constants.ts:4` | source-verified |
| RFV resolution | qualityPct + (noise-0.5)*16, seeded | `src/farmbench/engine/forage.ts:814-820` | source-verified |
| Value factor | clamp(rfv/100, 0.6, 1.2) on `valueCentsPerKg` | `src/farmbench/engine/forage.ts:826-844` | source-verified |
| Inventory publish | `valueCents` and `testedRfv` written | `src/farmbench/engine/forage.ts:833-843` | source-verified |
| Sale read | `sell_forage` reads `lot.testedRfv` | `src/farmbench/tools/registry/markets.ts:733`, `:747-753` | source-verified |
| Doc claim | "sale paths scale realized price from that same published RFV" | `lat.md/livestock-systems.md:227` | source-verified |

## What works

- The test is state- and seed-derived, not caller-decorated; it revalues the inventory lot and the
  sale price is scaled by the same published number.

## What is broken

- `tests.find(...)` returns the **oldest** resolved test; once `lot.testedRfv` equals it, a second
  test's RFV is never applied, although its fee was paid (`forage.ts:822-827`).

## Fix

Select the latest resolved test (`findLast` or sort by `resultDay`) and retire superseded tests.
