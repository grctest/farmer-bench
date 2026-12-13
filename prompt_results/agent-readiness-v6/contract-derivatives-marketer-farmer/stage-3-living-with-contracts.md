# Stage 3 - Living with contracts

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Tool | Phase | Registration | Engine |
|---|---|---|---|
| `roll_forward_contract` | `*` (dispatcher phase rules still apply) | `src/farmbench/tools/registry/advanced-systems.ts:1310` | `contractRollOutcome` (`src/farmbench/engine/marketing-contracts.ts:1522-1586`) |
| `cancel_forward_contract` | `*` | `advanced-systems.ts:1656` | `contractCancelOutcome` (`marketing-contracts.ts:1588-1680`) |
| `claim_force_majeure` | `*` | `advanced-systems.ts:1827` | `forceMajeureClaimStatus` (`marketing-contracts.ts:1665-1680`) |

## Traced behavior

- **Roll reprice:** the new price is the engine spot (`marketPrice`) except for
  a priced HTA, which keeps its locked price so a roll cannot become a free
  option (`advanced-systems.ts:1354-1372`).
- **Fee overrides:** caller `feeCentsPerUnit` is accepted only inside
  `CONTRACT_FEE_BANDS.htaRoll`; otherwise `ignoredFeeOverride` is reported
  (`marketing-contracts.ts:1539-1565`).
- **Cancel:** buyback at engine spot plus the published shortfall adder, with
  the fee clamped to `CONTRACT_FEE_BANDS.htaShortfallCancellation`
  (`marketing-contracts.ts:1605-1650`). The net is split into spread and fee
  ledger legs (`advanced-systems.ts:1710-1760`).
- **Shortfall buyback posts once:** the contract is updated with the net and
  status after posting; a repeat cancel finds nothing left
  (`advanced-systems.ts:1340-1350`).
- **Force majeure relief requires evidence:** inspector sign-off or a weather
  record; a filed claim without evidence is breach fees
  (`marketing-contracts.ts:1665-1680`).

## Verified finding

- **M35-R2 (Low):** `roll_forward_contract` reads the new delivery day with
  `numberArg(input, 'deliveryDay', state.clock.day)` (`advanced-systems.ts:1404-1420`),
  so an omitted argument re-dates the contract to **today** (no check that the
  new delivery is later than the old). A caller intending only a fee-paid roll
  can make the contract due immediately, and a delivery to an earlier day than
  the original is accepted.

## Stage verdict

**Partially functional.** Repricing and fee bands are engine-owned and
one-posting, but the roll's delivery-day default is destructive.
