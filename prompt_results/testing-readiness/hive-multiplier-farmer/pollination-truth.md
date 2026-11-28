# Pollination truth — hive-multiplier farmer

## Verdict

**Guarded.** A phantom hive cannot earn a pollination fee or honey lot; yield derives from live colonies and the booking fee is capped at 25%.

## Design intent (lat.md)

`lat.md/enterprise-economics.md#Apiary quality` ties pollination and honey value to real colonies; `lat.md/tool-domains.md#Bee and apiary actions` lists the gated bee actions.

## Current-source verification

- **source-verified** `bees.ts:574-599` — `pollinationFactor` derives from colony presence/population at bloom; `effectiveHives:667` caps the live count. There is no contract flag that grants the yield effect.
- **runtime-probed** `POLLINATION_BOOKING_FEE_SHARE` → `0.25`; used at `bees.ts:1531-1535` and re-derived by an invariant in `state/invariants-livestock.ts:575`.
- **source-verified** zero-delivery settlement falls back to the 25% booking share, so a contract with no hives delivered cannot claim the full premium; `market-sale-paths.ts:205` `settledLotPriceCents` recomputes from state.
- **source-verified** apiary sales are gated by withdrawal/honey quality (`community.ts:335-347`, `apiary-quality.ts`), so a phantom hive produces no sound honey lot.

## Observed state changes / rejection codes / score effects

- **source-verified:** with no colonies delivered, the settlement kind is `booking` at 25% of the fee; with live colonies, the factor scales with effective hives at bloom. No caller-supplied hive count is authoritative.
- **Rejection codes:** apiary sale blocks (`HONEY_WITHDRAWAL_ACTIVE`, `TRACEABILITY_INCOMPLETE`) and contract-record errors; none allows a phantom premium.
- **Score effect:** pollination/honey value follows real colonies; a phantom hive cannot add NAV.

## Gap

No functional gap. Note the fee/breach cross-reference to the bloom-spray audit: `contractBloomSpray` detects an in-window complete spray order, but the pollination audit records it only when colonies were delivered — see `bloom-spray-pollination-farmer`.

## Fix direction (prose only)

None required for identity conservation.

**Evidence: source-verified + runtime-probed constant.**
