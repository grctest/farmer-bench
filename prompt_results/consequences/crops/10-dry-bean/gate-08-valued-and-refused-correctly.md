# Gate 8 - Valued and refused correctly

Verdict: **Partially functional.** The pound quote, moisture/split/FM docks and sample-grade cap are consistent at the outlets, but zoned harvest skips the dry-bean shatter settlement and a signed specialty contract does not count at harvest.

Audit identity: seed 1, standard ruleset, 365-day horizon, full observability,
herd livestock detail, baseline perturbation, standard difficulty, pragmatist
stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `sell_spot`, `sell_direct`, `deliver_to_coop`, `settle_elevator`, `settle_specialty_contract`, `sell_product` redirect |
| Registration and availability predicate | `availableToolsForState`; raw crop redirect |
| Handler | `markets-tool-sell-spot.ts`; `community.ts#deliver_to_coop`; `logistics.ts#settle_elevator`; `markets-specialty.ts` |
| Engine mutation | lot decrement; cash/crop-sales |
| Scheduler/Night caller | none |
| Persisted state | lot removal; ledger |
| Observation/alert | quote tools |
| Recovery action | sample, dry (unreachable), sell elsewhere |
| Buyer/disposal gate | `settledLotPriceCents` -> `cropQualityRefusal`; `dryBeanDockCentsPerLb`; `specialtyIdentityGates` |
| Ledger/NAV settlement | `sellSpotLot`; `postSpecialtySettlement` |
| Source symbols | `market-sale-paths.ts#settledLotPriceCents` (dry_bean severe 22%, per-lb dock); `crop-quality.ts#dryBeanDockCentsPerLb`, `#DRY_BEAN_REFUSAL_SPLITS_PCT` 10, `#DRY_BEAN_REFUSAL_FM_PCT` 6; `timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` (dry_bean); `crop-completion.ts#hasOpenContractForCrop`; `crop-completion-harvest.ts` zoned vs whole-field shatter |
| Evidence class | source-verified |

## Outlet consistency

| Outlet | Result |
|---|---|
| `sell_spot` / `sell_direct` | pounds x cents/lb; dry-bean dock applied; grade capped sample above 22% moisture |
| `settle_elevator` | works as a pound lot only if it was delivered; `haul_load` refuses lb, so not reachable for dry bean |
| `deliver_to_coop` | refused (requires bu) |
| Specialty settlement | premium path only with a signed programme; harvest fallback 0.8 applies if no forward contract |
| Zoned harvest | **omits** `dryBeanPodShatterLb` (whole-field applies it) |

No caller grade label upgrades a dry-bean lot at `settledLotPriceCents`; the severe-moisture and refusal rules are re-derived from lot truth.
