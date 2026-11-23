# Stage 6 — Gain/loss posting

The sale posts a genuinely balanced ledger entry: cash debited by net proceeds, equipment credited by book value, and the difference booked as `other_income` (gain) or `equipment_disposal_loss` (loss). `applyEffects` recomputes `finance.cashCents` from that ledger, so the cash movement is real. The defect is the *basis*: for opening machines the equipment ledger account is empty, so a disposal books the whole net as gain rather than a gain/loss against carrying value.

## What works

- The entry construction is at `tools/registry/machinery.ts:512-549`: conditional `cash` debit (`:513-521`), `equipment` credit (`:522-530`), `other_income` credit for gain (`:531-539`), `equipment_disposal_loss` debit for loss (`:540-548`), posted through `applyEffects` (`:550-559`). The auction path uses the identical pattern (`tools/registry/machinery-auction.ts:199-246`).
- `applyEffects`' `post` branch calls `postLedgerEntry` then sets `cashCents = accountBalanceCents(ledger, 'cash')` (`src/farmbench/engine/effects.ts:124-138`), so cash is ledger-derived, not a manual bump.
- Committed test asserts full conservation: `assertLedgerBalanced` and `cashCents === initialCash - 2_800_000 + 2_022_000` (`tests/unit/runner/tool-dispatcher-continued.test.ts:501-505`). My seed-1 probe likewise showed cash 10,000,000 → 10,316,958 exactly matching net proceeds 316,958. [[lat.md/enterprise-economics#Chains and sale paths]]

## What is broken or missing for an AI agent

- **F-03 — zero-basis gain.** For the starter tractor, `bookValue` resolves to 0 because `accountBalanceCents(ledger, 'equipment')` is 0 (`tools/registry/machinery.ts:506-509`; probe `EQUIP_LEDGER 0 -> 0`). Result: `gainCents = 316,958`, `other_income` = 316,958, `equipment_disposal_loss` = 0 (probe). The "gain" equals gross proceeds, not proceeds minus basis. [[lat.md/scoring#Scoring and benchmark#NAV and outcomes]]
- For a machine bought in-run the basis is correct: probe used-buy at 1,470,000 → sale net 344,755 → `equipment_disposal_loss` 1,125,245 and `equipment` ledger 1,470,000 → 0. The inconsistency between opening and acquired assets means the agent cannot reconcile like-for-like across the season.
- Because book value is capped by the equipment account, a machine whose ledger basis has been consumed/credited by another path cannot book a proper gain either.

## How to fix

- Seed opening machine basis into the `equipment` ledger (or use a state-derived basis as in the Stage 3 fix) so gain/loss is always proceeds minus a real carrying value.
- Add `bookValueCents`, `gainCents`, `lossCents` to `sell_machine` result data and a probe assertion that an opening-machine disposal posts a non-zero basis credit.
- Keep `assertLedgerBalanced` in the regression test; add the opening-asset case to it.

## Evidence

Source-verified: `tools/registry/machinery.ts:506-559`; `tools/registry/machinery-auction.ts:193-246`; `engine/effects.ts:124-138`; `engine/ledger.ts` `accountBalanceCents`/`postLedgerEntry`; `tests/unit/runner/tool-dispatcher-continued.test.ts:501-505`. Seed-1 probe ledger balances quoted above. Probe caveat in folder README. [[lat.md/validity-evidence#Baselines]]
