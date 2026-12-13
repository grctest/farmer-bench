# Stage 4 - Noisy fidelity

Does noise perturb values only - not state, ids or counts?

## Contract

`lat.md/providers.md#Fidelity and perturbation`: `noisy` rescales soil water
(+/-8%), GDD (+/-3%) and herd health (+/-3 points) with seed-addressed noise and
may add an ambiguous alert.

## What the source shows (verified)

- Main observation (`src/farmbench/runner/observability.ts:196-211`):
  `transformFields` and `transformHerds` spread each record and change only
  numeric readings (`:98-150`); ids and array lengths are untouched. One
  fixed-id ambiguous alert may be appended (`:163-178`), which the contract
  explicitly allows. Counts (`fieldCount`, `workOrderCount`, `noticeCount`) are
  unchanged and remain correct because no record is removed.
- Tool reads (`:435-446`): only numeric properties named in
  `NOISY_NUMERIC_KEYS` are rescaled; ids, strings, booleans, arrays and counts
  are untouched.
- Determinism: noise is derived from `canonicalHash({observability: key})`
  (`:72-81`), not from an RNG stream.
- State: the functions never receive or return `FarmState`; they copy the
  observation. No settlement path consumes their output.

## Defects

- **FL-02 (Medium)** - the shared magnitude is applied *relatively*
  (`scaled = value * (1 + noise)`, `:83-85`) to every key in
  `NOISY_NUMERIC_KEYS` (`:317-324`). `healthPct: 3` therefore means +/-300%
  (not +/-3 points) and `soilTemperatureC: 1` means +/-100% (not +/-1 C) on tool
  reads, while the main observation applies them additively
  (`:109-114,130-136`). A health of 80 can project to -160..320.
- **FL-07 (Low)** - noisy values are never clamped: herd health can exceed 100
  or go negative and soil water can pass zero near the boundary
  (`:104-116,130-136`).

## Verdict

**Values-only holds for ids, counts and state; the magnitude semantics and
range bounds are wrong.**
