# 04 — Ecosystem value: is credit NAV realizable?

## Contract (lat.md)

`lat.md/marketing-channels.md` says `ecosystemNavCents` carries credit value
into NAV, counts only verified records net of registry fee, and that
`settle_ecosystem_credits` settles at the programme price. `lat.md/scoring.md`
puts `ecosystemCredits` in both NAV bases and applies the forced haircut table.

## What the code does

- `ecosystemNavCents` (`src/farmbench/engine/ecosystem-markets.ts:1085`)
  returns 0 unless the record is `verified` and unsettled, otherwise
  `ecosystemCreditPaymentCents(program, creditsIssued)`.
- The default pricer `defaultEcosystemCreditsCents`
  (`src/farmbench/engine/scoring.ts:303`) aggregates `ecosystemCreditsNavCents`
  (ecosystem-markets.ts:882) into the `ecosystemCredits` raw bucket in
  `collectRawSums` (scoring.ts:925).
- `settle_ecosystem_credits` (`src/farmbench/tools/registry/advanced-systems.ts:2398`)
  pays `ecosystemSettlementCents(record, program)` (ecosystem-markets.ts:532),
  which is the **same** `ecosystemCreditPaymentCents` formula, posts cash, and
  marks the record settled (so the NAV bucket drops to 0).
- `get_ecosystem_markets` (`advanced-systems.ts:323`) returns records plus
  `totalNavCents`.
- `FORCED_LIQUIDATION_HAIRCUTS.ecosystemCredits = 0.5`
  (`src/farmbench/engine/scoring.ts:1181`), holding = 1.

## Evidence class

`source-verified` (caller chain: `settle_ecosystem_credits` →
`ecosystemSettlementCents` → `postLedgerEntry` → record marked settled, then
`ecosystemNavCents` returns 0). `runtime-probed` read:
`get_ecosystem_markets` on seed 1 returns `records: []`, `totalNavCents: 0`,
`totalPendingClawbackCents: 0`.

## Status

- Evidence class: `source-verified` + `runtime-probed` (read route)
- The credit really enters NAV and the settlement route really pays cash, so
  the realization path exists and is reachable.
- **Finding (MEDIUM):** the forced basis carries ecosystem receivables at 0.5×
  while settlement pays them at 1.0×. A forced-basis score therefore reports
  half the value that the live settlement tool would actually pay, and
  settling a record in a bankrupt run would *increase* the forced NAV (a
  receivable becomes cash worth twice its forced mark). Fix: set the forced
  ecosystem haircut to the settlement realization (1.0, like receivables) or
  price the forced mark from the settlement quote, per F6.
