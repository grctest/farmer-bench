# Stage 3 — Book value

`resaleValueCents` is a genuinely live state field, maintained by wear/repair and consumed by the NAV machinery bucket, so it is not a display-only number. The suspicious part is the *sale's* notion of book value: `sell_machine` derives it from the `equipment` ledger account, which is zero for opening machines. In that case the handler books the entire net proceeds as `other_income` rather than as a recovery against a carrying basis.

## What works

- `resaleValueCents` is a persisted `MachineState` field (`src/farmbench/engine/state/types.ts`/`land-state.ts` patterns) written at purchase (`tools/registry/machinery.ts:407-411`), at wear (`engine/machinery.ts:160`) and at repair (`:226`), and read by scored NAV (`engine/scoring.ts:339-342`). It is a real, mutating book value. [[lat.md/scoring#Scoring and benchmark#NAV and outcomes]]
- `buy_machine` posts an `equipment` debit and `cash` credit for the purchase through `applyEffects` (`tools/registry/machinery.ts:429-446`), so a machine bought *during* the run has an equipment-ledger basis. Probe seed 1: buying a used tractor for 1,470,000 left `equipment` ledger = 1,470,000.
- `accountBalanceCents(state.ledger, 'equipment')` is the canonical ledger balance reader (`engine/ledger.ts`), used the same way by the auction settlement path (`tools/registry/machinery-auction.ts:193-196`). [[lat.md/enterprise-economics#Chains and sale paths]]

## What is broken or missing for an AI agent

- **F-03 — opening-asset book value is zero.** `bookValue = Math.min(machine.purchaseCostCents ?? 0, Math.max(0, accountBalanceCents(state.ledger, 'equipment')))` (`tools/registry/machinery.ts:506-509`). For the starter `utility_tractor_75` the equipment ledger balance is 0 (probe: `EQUIP_LEDGER 0 -> 0`), so `bookValue` is 0 even though the machine carries `fullConditionValueCents` 1,080,000 and `resaleValueCents` 702,000. The handler then books `gainCents = proceeds - 0 = 316,958` to `other_income` and no `equipment_disposal_loss` (probe: `OTHER_INCOME 316958 DISPOSAL_LOSS 0`). The gain/loss is not against a real basis.
- The same flaw means the `equipment` credit entry (`:522-530`) is skipped when `bookValue` is 0, so the ledger does not reflect disposal of the opening asset.
- An agent reconciling "gain" against the purchase price will see a number that is really just gross proceeds, because the opening machine's cost was never seeded into the equipment account by `createRun`.

## How to fix

- Seed the `equipment` ledger account with opening machine carrying values in `createRun` / `src/farmbench/engine/state/opening-scenarios.ts:117-129` (post the basis as an asset debit), so `accountBalanceCents(ledger, 'equipment')` is non-zero at day 1.
- Alternatively, derive book value directly from state: `Math.min(machine.purchaseCostCents ?? fullConditionValueCents(machine), fullConditionValueCents(machine))` and always post the matching `equipment` credit, even if the ledger account was 0.
- Add a probe/test that disposing an opening machine posts a gain/loss consistent with its stated basis and leaves the equipment ledger balanced.

## Evidence

Source-verified: `tools/registry/machinery.ts:404-411,429-446,499-549`; `engine/machinery.ts:233-255`; `engine/scoring.ts:339-342`; `engine/ledger.ts` `accountBalanceCents`; `engine/state/opening-scenarios.ts:117-129`; `tools/registry/machinery-auction.ts:193-196`. Seed-1 probe: equipment ledger 0 → 0, other_income 316,958, disposal loss 0. Probe caveat in folder README. [[lat.md/validity-evidence#Baselines]]
