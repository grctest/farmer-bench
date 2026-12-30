# 5. Profit

## Scope

Does a blight year settle a worse price once, with a fixed-seed counterfactual
showing the protected field earns more?

## Design intent (source-verified)

- Harvest sets `valueCentsPerUnit = max(0, round(base_price * settledValueFactor) - dockage)`
  at `crop-completion-harvest.ts:1552-1554`, where `settledValueFactor` folds
  `quality.valueFactor * ... * diseaseFactor` (line 1452-1465).
- Sale paths settle through `settledLotPriceCents` (`market-sale-paths.ts`) and
  post one ledger entry per sale.
- Potato is a **strict contract crop**: `CONTRACT_SALE_STRICT_CROPS` includes
  `potato` and `pumpkin` (`timing-curves.ts:1069-1071`), so `contractSaleMode`
  returns `'no_contract'` without a signed open buyer contract.
- `sign_marketing_contract` (`markets.ts:862`) is the registered tool that creates an
  open buyer contract; `sell_direct` (`market-channels.ts:499`) and `sell_spot`
  both go through the contract gate.

## Runtime verification (seed 1)

`probes/probe-quality-profit.seed1.ts` / `.out` (whole-field, 40 ac, 10,560 cwt lot,
harvest day 240, sold via `sign_marketing_contract` then `sell_direct` to
`direct_local`):

| Arm | Lot grade | Lot value / cwt | Sale revenue | Cash delta |
|---|---|---|---|---|
| blight 0.8, no spray | `sample` | 460 c | 4,857,600 c | 4,857,600 c |
| blight 0.8, in-window spray | `sample` | 705 c | 7,444,800 c | 7,444,800 c |
| blight 0.1, no spray | `US No. 1` | 811 c | 8,564,160 c | 8,564,160 c |

- Cash delta equals `revenueCents` exactly in every arm — the sale settles once.
- Protected minus unprotected: **+2,587,200 c ($25,872)**.
- Low-blight minus unprotected: **+3,706,560 c ($37,065.60)**.

## What works

- A blight year settles a lower per-unit price once at sale (460 vs 811 c/cwt).
- The protected counterfactual earns more at the same seed and same weather
  (+25,872 dollars-cents on the probe lot).
- Potato has working direct (`direct_local`, `direct_csa`) and contract outlets
  after a marketing contract is signed.

## What is broken (for an AI agent)

1. **Potato cannot be sold without a signed contract, and the refusal is misreported.**
   Calling `sell_spot` or `sell_direct` on a potato lot without an open contract
   returns `NO_CONTRACT_CODE`, which is not a registered tool code; the dispatcher
   maps it to `HARNESS_ERROR` ("tool sell_spot returned unregistered result code
   NO_CONTRACT"). The refusal also carries
   `enablingTool: 'sign_forward_contract'`, which is not a registered tool — the
   registered tool is `sign_marketing_contract` (`markets.ts:862`).
2. **The zoned default farm loses the protected premium.** Because the zoned harvest
   path has no timing adjustment and no persisted pressure, a timely spray on the
   default `F-001` does not lift the lot value (probe: `valueFactor` identical with
   and without spray).
3. **Unit label on direct root sales.** `sell_direct` to `direct_local` reports
   `channelUnit: "bu"` / `saleUnit: "bu"` for a `cwt` potato lot (the price is
   actually per cwt because the lot unit is cwt); the readout is mislabeled.
4. The harvest report sets `contractSettlementMode: "spot_fallback"` even when a
   contract is signed after harvest; this is informational but can confuse an agent
   about whether the lot will be refused.

## Fix

- Register `NO_CONTRACT` (and `UNSELLABLE_CROP`, `CROP_QUALITY_REFUSED`) in
  `src/farmbench/tools/tool-codes.ts` so the dispatcher returns a rejected envelope
  rather than `HARNESS_ERROR`.
- Change the `noContractRefusal` `enablingTool` from `sign_forward_contract` to the
  registered `sign_marketing_contract` (`market-sale-paths.ts:111-118`).
- For zoned potato harvests, persist blight pressure and apply the protectant timing
  adjustment so the protected counterfactual earns more on the default field too.
- Fix `channelSaleUnit` fallback for root crops (`direct_local`) so a `cwt` lot is
  reported as `cwt`.
- Update the harvest report's `contractSettlementMode` at sale time, or clarify the
  readout as harvest-time state.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1)
- Outcome: **price chain settles correctly on whole-field; the default zoned field
  loses the protectant profit and the contract refusal is misreported**
