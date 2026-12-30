# Hub assertion

**Scope:** confirm `assertStateInvariants` checks every quantity and money field on each commit.

## Source trace

- `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:256`) is the single composition root (`lat.md/invariants.md#Invariant hub`) and runs on every validated tick and persisted read.
- It calls `assertNonNegative` (`invariants.ts:1702`), which builds a `values` list covering:
  - `finance.debtCents`, term-loan balances, tax accruals, `operatingLineCents`, negative/insolvent day counters;
  - every `inventory.<id>.quantity` and `inventory.<id>.valueCents`;
  - land parcel values/mortgages, machinery and structure resale values, livestock head/value/feed reserve, apiary value/population, obligations, ledger account debit/credit totals, scheduled amounts, work-order `acres`, field `acres`.
- The check at `invariants.ts:1819` is:
  - `fractionalLabels.has(label)` → only `Number.isFinite(value) && value >= 0`;
  - otherwise → `Number.isSafeInteger(value) && value >= 0`.
- `fractionalLabels` is populated by `isFractionalInventoryUnit(unit)` (`invariants.ts:1693`), which returns true for `CANONICAL_UNITS.mass` (`g, kg, lb, cwt, short_ton, tonne`), `CANONICAL_UNITS.volume` (`mL, L, US_gal`), and `'t'`; plus `workOrders.acres` and `fields.acres`.
- `finance.cashCents` is checked separately for `Number.isSafeInteger` only (`invariants.ts:1824`) — negative cash is allowed by design (signed money).
- Other money rules live in delegated validators (e.g. `assertInsuranceState` for policy cents, `assertLedgerBalanced` for double-entry), all reached from the hub.

## Runtime evidence (seed 1)

**P6 (runtime-probed)** — mutate the seed-1 state and call `assertStateInvariants`:

| Mutation | Result |
|---|---|
| `inventory.L-PROBE.quantity = 0.5` `kg` | **PASS** (exempt) |
| `0.5` `cwt` | **PASS** (exempt) |
| `0.5` `short_ton` | **PASS** (exempt) |
| `0.5` `tonne` | **PASS** (exempt) |
| `0.5` `L` | **PASS** (exempt) |
| `0.5` `bu` | REJECT `state contains a negative or unsafe quantity: inventory.L-PROBE.quantity=0.5` |
| `0.5` `lot` | REJECT |
| `-1` `kg` | REJECT |
| `2^53` `kg` | REJECT (canonical JSON safe-integer guard) |
| `finance.cashCents + 0.5` | REJECT `finance.cashCents must be a safe integer` |
| `finance.cashCents = 2^53` | REJECT |
| `finance.debtCents = -1` | REJECT |

## What works

- The hub does visit **every** inventory quantity and all money fields; no field is skipped.
- Non-integer count units (`bu`, `lot`, `bunch`, `stem`) and negative values are rejected.
- Fractional/unsafe money is rejected everywhere the hub sees it; the ledger and insurance validators add domain money rules.

## What is broken or missing

1. **Mass and volume quantities are exempt by construction**, so fractional `kg`/`lb`/`cwt`/`short_ton`/`tonne`/`L` values are legal state. This is a deliberate code decision (comment: "Units whose inventory quantities are legally fractional") that contradicts the prompt's lens and `lat.md/core-primitives.md#Money and rounding` ("physical quantities must instead pass `assertNonNegativeInteger`").
2. **`assertSafeInteger` is not used by the hub at all** (0 occurrences in `invariants.ts`); the hub re-implements the integer test inline at line 1819, so the published guard and the actual invariant can drift.
3. **`'t'` is in the exemption but is not in `CANONICAL_UNITS.mass`** (which uses `tonne`); it is a stray allowance that accepts non-finite-protected but fractional `t` if any lot uses it.

## Fix

- If the safe-integer quantity contract must hold, remove mass/volume from `isFractionalInventoryUnit` and round quantities at every writer (see [02-unit-conversion.md](02-unit-conversion.md), [03-rate-application.md](03-rate-application.md)). Add a `kind` field to distinguish fractional mass flows (nutrient/water balances) if those genuinely need floats.
- Replace the inline `Number.isSafeInteger` test at `invariants.ts:1819` with `assertSafeInteger` so there is one guard.
- Remove the stray `'t'` exemption or add `'t'` to `CANONICAL_UNITS.mass` with a converter.
- Alternatively, if fractional mass is the intended design, correct the docs and this prompt's guarantee explicitly (finding F1).

## Status

- Evidence class: `lat.md` + `source-verified` + `runtime-probed` (P6)
- Outcome: **partial** — money fully checked; amounts/`bu`/`lot`/negatives/unsafe rejected; mass/volume fractional values accepted by design.

