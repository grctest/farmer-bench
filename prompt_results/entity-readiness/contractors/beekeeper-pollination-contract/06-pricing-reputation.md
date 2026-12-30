# 06 — Pricing and reputation

## Scope

`feeCentsPerHive = max(1, round(7750 × bidFactor))`, `bidFactor = 0.9 + uniform × 0.2`, the calibrated consumer vs the catalog `pollination_fee_cents_per_colony` 5000, caller price non-override, hive value 25,000¢, and whether standing/buyer-channel gates can bypass the posted fee.

## Evidence matrix

| Element | Source symbol | Evidence class |
|---|---|---|
| Calibrated band | `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_APIARY.pollinationContractCentsPerHive` = `{min: 6500, max: 9000}` | source-verified |
| Midpoint consumer | `#calibratedPollinationFeeCentsPerHive()` = `(6500+9000)/2` = 7750 | source-verified |
| Bid factor | `src/farmbench/engine/bees.ts#pollinationOfferFeeCentsPerHive(seed, yearIndex)`: `0.9 + uniform(...)*0.2`; `Math.max(1, Math.round(7750 * bidFactor))` | source-verified |
| Live price vs catalog | offer uses `pollinationOfferFeeCentsPerHive`; `pollination_fee_cents_per_colony` (5000) is unused in the contract path | source-verified |
| Caller cannot set price | `accept_contract` reads only `offerId`, `hiveCount`, `fieldId`, `cropId`; `feeCentsPerHive` comes from the regenerated offer | source-verified |
| Hive value | `apiary.json` `hive_value_cents: 25000`; `assertApiaryContracts` allows ≥ 0; not linked to the fee | source-verified |
| Buyer-channel gate | `src/farmbench/engine/apiary-quality.ts#buyerChannelGate` used only by `registry-livestock-sales.ts:1245` (honey sale); does not gate contract fee | source-verified |
| Standing at 50 | `src/farmbench/engine/reputation.ts#COUNTERPARTY.beekeeper` seeded at `DEFAULT_REPUTATION_SCORE = 50`; offer fee does not read standing | source-verified |
| **Fee is actually posted?** | `manageApiaryContracts`: `internalPollination = pollinationContractIsInternal(state,{fieldId})` is always true because `bindingFieldId` is resolved from `state.fields`; → `feeDepositCents = 0`, `direction: 'internal'`, `feePosted: false` | source-verified |
| **Settlement charge?** | `createApiarySystem`: `internalService` true → `nightPayableCents = 0`; no ledger posting | source-verified |

## Trace

`offers` → `feeCentsPerHive = max(1, round(7750 × (0.9 + u×0.2)))`. The price is engine-derived and caller cannot override it. However `accept_contract` requires `fieldId` to be a field in `state.fields`; `pollinationContractIsInternal` returns true for any such field, so `internalPollination` is always true in the reachable tool flow: the contract is tagged `direction: 'internal'`, `feePosted: false`, `feeDepositCents: 0`, and the blocking deposit branch is unreachable (the `INSUFFICIENT_FUNDS` gate and 25% deposit only apply to hand-injected non-internal state). At Night, `internalService` short-circuits `nightPayableCents` to 0. `buyerChannelGate` and standing never alter the fee.

## Verdict

**Not functional.** The calibrated pricing formula exists and is correctly applied to the quoted `feeCentsPerHive`, and the legacy 5000¢ catalog fee is not used. But the fee is never charged, deposited or settled on the only reachable contract path. Economically the contract is free.

## Findings

- **F-01 (High)** — no fee posts at acceptance or settlement for any publicly accepted contract (all are classified internal).
- **F-02 (High)** — the neighbour apiary has no pricing/capacity presence; the farm is the beekeeper.
