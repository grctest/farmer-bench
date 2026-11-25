# Stage 5 — Settlement

**Prompt requirement:** does settlement actually fire and pay the full fee for aligned flowering?

## What works

- Settlement fires at `phase === 'night'` on the contract's `endDay` for `yearIndex === completedClock.yearIndex` (`src/farmbench/engine/bees.ts:1279-1287`). It maps each accepted contract to `status:'settled'` with `fulfilledColonies`, `settlementCents`, `settlementKind`, `feeFactor`, `pollinationDelivered`, `calibratedFeeBandCentsPerHive` and a `deliveryBasis` string (`:1353-1379`).
- Delivery settlement pays `contract.feeCentsPerHive * fulfilledColonies * feeFactor`, where `feeFactor = (1 - beekeeperFallout.feeDockShare) * forageScale` (`:1317-1341`). With full bloom overlap, good forage and beekeeper coordination, `feeFactor` approaches 1, i.e. full calibrated fee. `forageScale` is bounded to ≥0.4 (`:1334`).
- Payment is balanced and reaches cash: `cash` debit / `livestock_sales` credit for the aggregate `pollinationRevenueCents`, and `finance.cashCents = accountBalanceCents(ledger, 'cash')` (`bees.ts:1389-1407,1477-1483`). `pollinationDelivered` and `settlementKind` are persisted in `apiaryContracts`.
- Unit tests verify the mechanics directly: `tests/unit/w1-honey-pollination.test.ts:140-150` asserts a flowering contract settles as `delivery` with fee > booking; `tests/unit/engine/bees-w7-environmental.test.ts:259-268` asserts a flowering target settles above a vegetative one. Those tests hand-build contracts with matching year indices.
- Design intent [[lat.md/livestock#Apiary]] (effective hives, calibrated fee band) is reflected in the settlement fields.

## What is broken / missing for an AI agent

- Settlement cannot fire for an offer generated mid-season because of the `yearIndex` mismatch (stages 2/4); the engine path is correct but the tool path that creates the contract feeds it mismatched keys.
- `feeFactor` includes `forageScale` from smoke/drought/rain (`bees.ts:1325-1335`); smoke taint and wildfire smoke days are frequent in seed 1 (see smoke scenario), so even a perfectly timed contract may pay materially below the nominal fee. The offer does not disclose this.
- Settlement silently skips `status !== 'accepted'` or `yearIndex` mismatch without emitting a rejection notice; an agent watching `inspect_contracts` sees an `accepted` contract whose window elapsed with no explanation beyond `missedContracts` in standing.

## How to fix

1. Fix offer year tagging (stage 2 finding) before accepting; add an end-of-window settlement notice with `settlementCents`, `kind` and `deliveryBasis`.
2. Add a `forageRisk` field to offers derived from current smoke/drought bands.
3. Add a dispatcher-level test that accepts an offer through `manage_bees` (not a hand-built contract) and settles it as `delivery` in the same year.
