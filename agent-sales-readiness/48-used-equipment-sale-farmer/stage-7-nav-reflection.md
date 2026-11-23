# Stage 7 — NAV reflection

The scored machinery bucket does react to the sale: it is the sum of `machine.resaleValueCents` (`src/farmbench/engine/scoring.ts:339-342`), so removing a machine removes its full resale basis from NAV while cash gains only the much smaller net proceeds. The net effect is that **selling lowers scored NAV** — a real state mutation, but one that makes the persona's resale strategy score worse the more it trades.

## What works

- `collectRawSums` folds `state.machinery.machines.reduce((total, m) => total + m.resaleValueCents, 0)` into the machinery bucket (`scoring.ts:339-342`). The bucket feeds both `computeNav` (holding, haircut 1) and `forcedLiquidationNav` (haircut 0.75) through the single `navCore`/`assembleNav` fold (`:468-482`, `:497-512`, `:578-583`), with reconciliation helpers `reconcileNavBreakdown`/`assertNavBreakdownReconciles` per [[lat.md/scoring#Scoring and benchmark#NAV and outcomes]].
- Cash bucket is `accountBalanceCents(ledger, 'cash')` (default pricer `scoring.ts:84-91`), which the sale's ledger post updates (F-6). Both bases are always returned by `scoreFarmRun` (`:596-614`).
- Probe seed 1: NAV machinery 6,378,000 → 5,676,000 (the sold machine's resale basis 702,000 removed); cash +316,958; NAV total 21,134,000 → 20,748,958 (a 385,042-cent drop). For the used flip, buying then selling leaves the machinery bucket unchanged and cash down by the ~1,125,245 loss — scored NAV falls either way.

## What is broken or missing for an AI agent

- **F-02 — selling is structurally NAV-destructive.** Because `resaleValueCents` is the NAV basis but the sale realizes `resaleValueCents × condition × 0.75` less commission/transport (F-01), realized cash is always below the removed bucket. Even at condition 100 the flat 0.75 guarantees a ~25%+ loss versus the bucket, so no buy/repair/sell loop can raise NAV through resale.
- The gain/loss income accounts (`other_income`, `equipment_disposal_loss`) are nominal postings that do not enter the asset-based NAV fold, so the posted "gain" does not repair the NAV drop; only cash does. [[lat.md/enterprise-economics#Chains and sale paths]]
- `fullConditionValueCents`, the stable basis that the docs say prevents NAV compounding (`[[lat.md/machinery-labor]]`), is **not** the NAV bucket (scoring uses `resaleValueCents`), so repairing raises NAV exactly once via the condition-scaled field — but the sale cannot realize that gain.

## How to fix

- After the F-01 single-scaling fix, re-check the balance: with gross = single-scaled quote minus commission/transport, a sale at high condition should approximately preserve NAV (cash ≈ removed bucket) rather than destroying ~27–58% of it; consider replacing the hardcoded 0.75 with the published friction curve (`engine/transaction-friction.ts`) so the haircut is documented and calibratable.
- Add a seed-1 counterfactual test comparing NAV of hold-vs-sell and buy-repair-sell, asserting the repaired-sale arm is not worse than holding a low-condition machine, per [[lat.md/validity#Exploits, metamorphic, and counterfactual]].
- Document in [[lat.md/scoring#Scoring and benchmark#NAV and outcomes]] that machinery is marked at `resaleValueCents`, not the stable basis.

## Evidence

Source-verified: `engine/scoring.ts:84-91,339-342,468-482,497-512,578-583,596-614`; `engine/effects.ts:124-138`; `engine/transaction-friction.ts:90-148`; `validity/exploits.ts:54-72` (`machineFlipBot`). Seed-1 probe NAV numbers above. Probe caveat in folder README.
