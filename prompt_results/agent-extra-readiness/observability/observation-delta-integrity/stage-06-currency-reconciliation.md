# Stage 6 - Currency reconciliation

Does `financeDelta` equal the before/after `buildObservation` finance fields exactly?

## Contract

`lat.md/finance.md#Night settlement` sequences real postings; the delta must not
invent a movement.

## What the source shows (verified)

`financeDelta` (`src/farmbench/engine/observe.ts:4020-4044`) is a plain
subtraction of the published finance fields:

- `cashCents`, `debtCents`, `operatingLineCents`: included only when different;
- `navCents`: included only when **both** previous and current are numbers and
  different (`:4034-4043`).

The observation's finance block is read straight from state
(`observe.ts:3692-3700`), and the fidelity transforms never touch it
(`src/farmbench/runner/observability.ts` has no finance key in its rewrite
sets), so the delta agrees with before/after `buildObservation` at every level.

## Assessment

The suspected `navCents ?? 0` fabrication is **not present**: the code guards
both operands instead of defaulting. The remaining ambiguity is that an absent
key means "unchanged", so "NAV unavailable on one side" and "NAV unchanged" look
identical to the consumer (OD-04).

## Defects

- **OD-04 (Low)** - no explicit `navAvailable` marker, and no cross-check of
  `financeDelta` against `changes.postings` (under delayed projection postings
  are emptied while finance stays, `observability.ts:221-225`, so a cash delta
  can appear with no posting evidence).

## Verdict

**Currency deltas are exact subtractions; NAV availability is ambiguous.**
