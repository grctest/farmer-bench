# Stage 5 — Clawback

## Scope

Does `ecosystemPermanenceClawback` actually reverse a verified credit by
debit cash and reducing buyer standing?

## What works

- `cancel_ecosystem_enrollment` (`programs.ts:1701`) resolves the record and
  program, computes `yearsHeld = ecosystemYearsHeld(record, clock)`, and calls
  `cancelEcosystemEnrollmentRecord` → `ecosystemPermanenceClawback`
  (`ecosystem-markets.ts:1094`).
- A verified record held less than `permanenceYears` returns
  `clawbackCents = paid × 2`, `status: 'cancelled'`,
  `reason: 'permanence_breach'`. A declared reversal percentage (met
  permanence) returns `paid × reversalPct / 100`.
- The handler posts a real ledger entry: `fines` debit for `clawbackCents`,
  `cash` credit for the paid portion, and `accounts_payable` credit for any
  shortfall when cash is insufficient.
- It then records a standing hit against the `processor` counterparty:
  `standingHit = clamp(round(clawbackCents / 10_000), 1, 25)`.

## Probe evidence (seed 1)

Cancelling the verified-and-settled 5-acre carbon record
(`ECO-0-1-2`, paid 3,150c) on day 1 returned:

- `clawbackCents: 6300`, `reason: 'permanence_breach'`, `yearsHeld: 0`
- `cashDelta: -6300`
- `buyerStandingBefore: 50`, `buyerStandingAfter: 49`
- ledger posting: `fines` debit 6,300 / `cash` credit 6,300
- record status becomes `cancelled` with `creditsIssued: 0`

## Gaps and notes

1. **The standing hit lands on `COUNTERPARTY.processor`, not an ecosystem
   registry counterparty.** There is no dedicated registry buyer in the
   reputation table; an ecosystem clawback therefore wires into processor
   standing. That satisfies "reduces buyer standing" only indirectly and could
   surprise an agent reading processor reputation after an unrelated credit
   breach. Fix: add/route an `ecosystem_registry` counterparty (or document the
   processor alias).
2. **Reversal-percentage clawback is unreachable in a one-season contract.**
   `permanenceYears = min(program.permanence_years, contractYears)` is 1 for
   the short-term option, and `yearsHeld` is 0 throughout year 0. Every cancel
   therefore takes the 2× permanence-breach branch; the `reversalPct` path only
   exists for multi-year records.
3. **A clawback after settlement is still allowed and double-charges the
   already-paid amount (intentionally 2×).** The probe cancelled after a
   manual settle (cash +3,150 then -6,300), so an agent can settle and cancel
   in the same day for a net -3,150 loss. Worth documenting as the published
   permanence rule, not a bug.
4. `ecosystemPendingClawbackCents` surfaces the projected liability in
   `get_ecosystem_markets` (probe: `pendingClawbackCents: 6300`) without
   mutating state — good orientation for the penalty.

## Evidence

- `lat.md/marketing-channels.md#Ecosystem markets` — "Permanence breach claws back twice the paid amount; a reversal claws back the declared percentage."
- `lat.md/community-welfare.md` — counterparty standing effects.
- `src/farmbench/engine/ecosystem-markets.ts:1094` (`ecosystemPermanenceClawback`), `:1138` (`ecosystemYearsHeld`), `:1148` (`ecosystemPendingClawbackCents`), `:904` (`cancelEcosystemEnrollmentRecord`)
- `src/farmbench/tools/registry/programs.ts:1701-1820` (`cancel_ecosystem_enrollment`)
- `runtime-probed`: `CANCEL_CLAWBACK`, ledger dump.
