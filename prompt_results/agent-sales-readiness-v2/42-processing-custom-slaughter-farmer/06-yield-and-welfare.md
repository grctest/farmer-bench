# Stage 6 — Yield and welfare

**Question:** do dressing yield and welfare multipliers change the dressed value posted as a receivable?

**Short answer:** welfare and transport multipliers do flow into the payout; dressing yield flows into the payout only in `send_to_processing`, and it is an inline literal. A second registered processing outlet, `process_livestock`, applies **no** dressing share at all and therefore mints more value from the same animal.

## Dressing yields in `send_to_processing`

`markets.ts:1686-1725` prices one head from persisted herd state:

| Species | Formula | Dressing share |
|---|---|---|
| feedlot | `weightLb * 0.62 * graded-carcass price * grade` | 0.62 |
| swine | `weightLb * 0.74 * pork price * swine grade` | 0.74 |
| broiler | `weightLb * 0.72 * meat-chicken price * broiler grade` | 0.72 |
| sheep | flat `20000 * grade` | none (weight ignored) |
| layer | flat `spent-hens` per-head price | none (weight ignored) |
| beef/dairy cull | `cullQuoteForHerd` per head | none (live cull quote) |

The three shares exist only as literals inside a template string (`payoutBasis`, lines 1695, 1700, 1708). They are not in the species catalog, the provisional register or a calibration band. The sheep and layer branches ignore weight entirely, so a 20 kg lamb and an 80 kg ewe settle identically at the same grade.

## Welfare and transport

- Carcass grade comes from state (`beefCarcassGradeForHerd`, `swineCarcassGradeForHerd`, `sheepCarcassGradeForHerd`, `meatChickenGrade`, `calfCullGrade`), and `gradeMultiplier` prices it (`markets.ts:1654-1685`).
- The transport/welfare settlement is `processorTransportSettlement` (`livestock-processing.ts:1120-1153`): it refuses a load below the welfare floor and returns `payoutMultiplier = welfarePremiumMultiplier(welfare) * transport.payoutMultiplier`.
- `send_to_processing` applies that multiplier once (`markets.ts:1826-1833`) and then the processor standing multiplier. Certification premium and the 5% late-sale haircut follow (`markets.ts:1855-1869,1836-1841`).
- The welfare curve is `welfarePremiumMultiplier` (`livestock-welfare.ts:74-90`): exactly 1 below the 65-point premium floor, up to +8% at 100. Below 50 delivery is refused.
- The acceptance helper's `priceMultiplier` is reported but is *not* the applied welfare term in this outlet (see [03-acceptance-helper.md](03-acceptance-helper.md)).

The probe shows the composition on seed 1: `welfareMultiplier: 1.034`, `transportPayoutMultiplier: 1.003`, payout `301` vs base `300` for two spent hens.

## The competing outlet removes dressing entirely

`process_livestock` (`src/farmbench/tools/registry/animal-care.ts:1153-1526`) is a registered, herd-gated processing tool. It mints an inventory lot through `livestockProductLotAmounts` (`animal-enterprises.ts:160-195`), which for a pound-priced product computes:

```
quantityLb = round(headCount * liveWeightKg / KG_PER_LB)   // KG_PER_LB = 0.45359237
valueCents = catalogPricePerLb * quantityLb
```

No dressing share is applied. It then debits inventory at that value (`animal-care.ts:1436-1441`), and `sell_product` prices the same lot at the same catalog base (`registry-livestock-sales.ts:646-701`).

Consequences for the same animal:

- swine: `process_livestock` is worth `1/0.74 ≈ 1.35×` the processor payout;
- feedlot: `1/0.62 ≈ 1.61×`;
- broiler: `1/0.72 ≈ 1.39×`.

`process_livestock` also has no slot, acceptance or transport gate. An optimizing agent should always choose it over `send_to_processing` for pound-priced species, which makes the receivable outlet a dead end rather than a profit path.

## Verdict

**Welfare works; dressing is inconsistent.** One outlet dresses, one does not, and the dressed shares are uncalibrated literals. The dressed-value model is not shared across processing paths.
