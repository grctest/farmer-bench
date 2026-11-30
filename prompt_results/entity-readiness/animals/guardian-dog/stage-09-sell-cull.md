# Stage 9 — When to sell/cull/price: not applicable (guardian dog, rerun3)

Verified current: no sale price exists; a sale attempt is refused non-destructively; removal is disposal/transfer, and aging/injury leads to replacement at 40000¢/head. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Sale refused | `livestock-sale-gate.ts#livestockSaleGate` | source-verified | pass |
| Disposal/transfer path | `predation.ts#DISPOSAL_METHODS`, movement tools | source-verified | pass |
| Replacement at acquisition cost | `animals.json#guardian_dog.purchase_price_cents_per_head=40000` | source-verified | pass |

## Full trace

- **Tool/action:** attempted `sell_product` on a dog → specific rejection, no posting.
- **Handler:** disposal charges a real cost; no grade/price override path.
- **Transport welfare:** applies only to a live transfer.

## Findings / now-fixed

- No money-mint finding at this stage.

## Renewal (current source, 2026-11-30)

**Stage 9 — When to sell/cull/price: not applicable (guardian dog, rerun3)** is **mostly functional** against current source. Live symbols for this path include `buyLivestock`, `assignGuardian`, `assignedGuardianReduction`, `guardianWalkReduction`, `predationRisk`, `species-husbandry.ts#SPECIES_CHORES`, `perform_species_chore`, `herdWelfare`, `livestockSaleGate`, `assertStateInvariants`. Fully functional now: the buy→assign→walk→reduction chain closes the former GD-01 High gap. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
