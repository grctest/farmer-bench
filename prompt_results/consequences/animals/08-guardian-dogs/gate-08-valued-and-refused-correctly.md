# Gate 8 — Valued and refused correctly

**Verdict: partial (source-verified).** Working dogs have no product outlet, but the generic live-head sale is not explicitly refused.

| Truth | Outlets | Behaviour | Source |
|---|---|---|---|
| Dog products | `sell_product` | catalog `products: []`; no livestock product maps to `guardian_dog` (`speciesForLivestockProduct` has no dog case) → no product can be sold | `registry-livestock-sales.ts#speciesForLivestockProduct` (:122-160) |
| Dog live head | `manage_livestock action:sell`, auction | **no guardian_dog refusal found**: `sellLivestock` prices any herd; `cullClassForHerd` falls through to the generic open-cow branch; a working dog can be sold as live head | `registry-livestock.ts#sellLivestock` (:2720-2990); `livestock-cohorts.ts#cullClassForHerd` (:1495) |
| Carcass / processing | `send_to_processing`, `cull_livestock` | `CULL_PRODUCT_BY_SPECIES` has no guardian_dog entry, so the processing product mapping fails rather than minting dog meat | `animal-enterprises.ts#CULL_PRODUCT_BY_SPECIES` (:148-156) |
| Dead dog | disposal | deadstock must be disposed, not sold (`DEADSTOCK_NOT_SALEABLE`); disposal fees apply | `livestock-sale-gate.ts#livestockSaleGate` (:673-690) |
| Predation losses | protected livestock outlets | losses depress herd head/value through the same persisted herd state the sale gate and grades read | `predation.ts#advancePredationNight`; `livestock-processing.ts` grades |
| Collateral / pledge | lending | no dog-specific collateral path was found; livestock value enters NAV generally | `scoring.ts#computeNav` |

The gap: the prompt requires any attempted dog sale/donation/pledge/relabel to be refused or documented lawful. Live sale is currently permitted with no guardian-specific refusal or documentation (GD-05). Evidence class: source-verified; no runtime probe.
