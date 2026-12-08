# Degenerate-input and non-finite probe

Numeric-safety audit: zero-acre fields, empty herds, zero divisors and extreme integers
must fail closed with specific codes and must never put `NaN`, `Infinity` or an unsafe
integer into state or a canonical hash.

## Verdict

**Partially functional.** The strongest guarantees hold: `canonicalHash` refuses
non-finite and unsafe-integer numbers, money helpers require safe integers, and the
zero-area / zero-head division sites inspected guard their denominators. The gap is at the
tool-schema boundary: generated numeric argument fragments are plain `{type:'number'}`, so
fractional kilograms and out-of-safe-range integers are accepted there (NaN/Infinity are
rejected by Ajv's strict number mode). Score assembly also lacks a terminal finite check.

Enhancement pass: `Partially functional` -> `Partially functional` (unchanged).
Counts: 2 confirmed, 0 corrected, 0 invalidated, 0 new. Both findings were re-verified
against current source; no stage claim required correction.

## Technical result

- `canonicalStringify`/`canonicalHash` throw on non-finite and unsafe integers
  (`src/farmbench/core/canonical.ts:98-108`, `56-64`). ✅
- `moneyFromCents`/`assertSafeInteger`/`assertNonNegativeInteger` reject non-safe values
  (`src/farmbench/core/money.ts:17-42`). ✅
- Zero-area denominators are guarded or throw:
  `spatial/layers.ts:221-232`, `soil-variable-rate.ts:246-249`, `soil.ts:1580`,
  `field-zones.ts:188`, `269`, `285`. ✅
- Zero-head divisions are guarded: `livestock-cohorts.ts:503`, `630`. ✅
- Schema boundary: `{type:'number'}` for numeric keys without bounds/integrality
  (`src/farmbench/tools/input-schema-fallbacks.ts:994-995`, `1408-1431`). ⚠
- `assembleNav` has no terminal `Number.isSafeInteger(total)` assertion
  (`src/farmbench/engine/scoring.ts:674-760`). ⚠

## Economic result

A rejected probe leaves state unchanged (handler not reached or handler rejects), so NAV
and terminal outcome stay reconcilable. A fractional/unsafe argument that a handler rounds
or truncates could still distort a quantity, but no non-finite value can reach the hash
because the hash refuses it. Runtime not re-probed.

## Evidence setup

Seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm",
horizon 365 days. Runtime **not re-probed**.

## Stages

- [stage-zero-acre-harvest.md](stage-zero-acre-harvest.md)
- [stage-empty-herd.md](stage-empty-herd.md)
- [stage-unsafe-arguments.md](stage-unsafe-arguments.md)
- [stage-hash-integrity.md](stage-hash-integrity.md)
- [stage-score-integrity.md](stage-score-integrity.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Findings

Medium 1, Low 1. See [findings-and-fixes.md](findings-and-fixes.md).
