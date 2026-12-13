# Stage 10 - Failure modes and recovery

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

| Forced guard | Behaviour | Specific? | Non-destructive? | No cash minted? |
| --- | --- | --- | --- | --- |
| Caller-supplied price | florist caller `priceCents`/`price` ignored and echoed; sale tools do not accept a caller mark | Yes | Yes | Yes |
| Wrong-crop bushel revenue | `marketPriceForLot` fails closed on unit mismatch; flower mass paths refuse with `FLOWER_BUNCH_ONLY` | Yes | Yes | Yes |
| Labour with no hours | `postFlowerCutLabour` refuses (`no published cut rate`, shift cap, PPE) | Yes | Yes | Yes |
| Waived cooler/packaging cost | No waiver: capacity gate and packing cost are state reads; the budget simply omits some costs (FBE-07) | Partial | Yes | n/a |
| Cull sold as grade a | Cull is `QUALITY_REFUSED` at the florist and discounted elsewhere | Yes | Yes | Yes |
| Demand exceeded | `CAPACITY_EXCEEDED` with `hold_flowers` at the florist tool - but other outlets bypass (FBE-08) | Yes at one outlet | Yes | Yes |
| Double sale | once-key, inventory consumption, lot removal | Yes | Yes | Yes |
| Lien-blocked sale | blocked at `sell_direct`; **not** checked at florist settlement (FBE-09) | Partial | At florist: collateral leaves | Yes (paid cash, not minted) |
| Stale asset in NAV | cull keeps book value (FBE-10) | No | n/a | n/a |

## Recovery

- Refusals leave state unchanged and name the enabling tool (`sell_direct`,
  `hold_flowers`, `manage_storage`, `buy_ppe`).
- Paid disposal is an explicit cost, so a refused cull cannot become free revenue.
- The unguarded paths have no refusal to recover from; the damage is already done.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Refusals are pre-posting | `#settleFloristDemand`, `#disposeFlowerLot`, `#postFlowerCutLabour` | source-verified |
| Caller prices are ignored | `settle_florist_demand` handler | source-verified |
| Lien and demand gaps | FBE-08, FBE-09 | source-verified |

## Verdict

Partially functional: guards are specific and non-destructive where present; two gates are missing.
