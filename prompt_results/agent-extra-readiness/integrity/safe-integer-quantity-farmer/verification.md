# Verification

## What was verified

- `assertSafeInteger` / `assertNonNegativeInteger` implementations
  (`money.ts:22-42`) and all live callers by grep: `units.ts`,
  `money.ts`, `ledger.ts:198-199`, `nav.ts:34,55-58`,
  `financial-report.ts:186,199,201,215`.
- Unit converters and the `convertByFactor` float path (`units.ts:92-218`).
- `toScaledInteger` rounding + assertion (`units.ts:184-196`).
- The hub's safe-integer sweep and its field list
  (`invariants.ts:1411-1538`), including the acres exemption.
- Ledger entry validation (`ledger.ts:552-570`).

## What was not verified

- A fixed-seed 365-day run with kilogram/tonne/hundredweight lots: **not
  re-probed**.
- Which specific handlers store a raw converter output; the finding is stated as
  a latent path, with the historical fractional-kg reports as context.
- Economic profitability.

## rg / grep queries used

- `assertSafeInteger|assertNonNegativeInteger`
- `length \+ 1` (for unit/suffix context)
- `convertByFactor|toScaledInteger` (read of `units.ts`)

## Evidence summary

| Claim | Evidence | Class |
| --- | --- | --- |
| Converters do not round | `units.ts:212-218` | source-verified |
| Only `toScaledInteger` rounds+asserts | `units.ts:184-196` | source-verified |
| Guard callers are limited | grep | source-verified |
| Hub sweeps a fixed field list | `invariants.ts:1411-1538` | source-verified |
| Fractional-kg lots were recorded | prompt | historical |
| 365-day runtime behaviour | not run | not re-probed |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.
