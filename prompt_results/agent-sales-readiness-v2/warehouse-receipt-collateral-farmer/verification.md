# Verification

Re-verified on 2026-12-30 against the current `src/` and `lat.md/` tree, with
fixed-seed (`1`) dispatcher probes.

## Evidence classes

| Class | Meaning | Count |
|---|---|---|
| `source-verified` | Symbol/file read and traced in the current tree | all anchors below |
| `runtime-probed` | Fixed-seed dispatcher invocation with recorded output | 4 probe files |
| `doc-verified` | Cited `lat.md` heading/path resolved | 5 |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live caller |
|---|---|---|---|---|
| `src/farmbench/engine/lender.ts#eligibleCollateralFromState` | yes | yes | yes | `observe.ts:5539`, `finance.ts`, `finance-credit.ts` |
| `src/farmbench/engine/lender.ts#collateralAdvanceCents` | yes | yes | yes | `borrowingBaseFromState` (`lender.ts:341`) |
| `src/farmbench/engine/lender.ts#COLLATERAL_PLEDGE_PREFIX` | yes | yes | yes | `pledgedCollateralIds`, `isCollateralPledged`, `recordCollateralPledge`, `observe.ts:5523` |
| `src/farmbench/engine/lender.ts#lienSaleGuard` | yes | yes | yes | `markets-tool-sell-spot.ts`, `markets.ts`, `market-channels.ts`, `logistics.ts`, `marketing-contracts.ts`, `market-system.ts` |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | `finance.ts` `get_lender_status`, scoring runner |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` | yes |
| `lat.md/marketing-channels.md#Forward contracts and collections` | yes |
| `lat.md/finance.md#Ledger` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/invariants.md` | yes |

## Fixed-seed runtime probes (`--seed 1`)

| Probe | Result |
|---|---|
| `probes/probe-collateral-loop.seed1.ts` | receipt → 460,000c eligible / 276,000c base; pledge → 276,000c headroom, base reported 0; sell blocked `SALE_REQUIRES_LIEN_RELEASE`; early release `PAYOFF_REQUIRED`; payoff → release → one sale settles +45,885c cash, NAV −115c |
| `probes/probe-borrowing-base.seed1.ts` | over-line draw refused pre-pledge; `operatingLine + 276,000c` draw OK post-pledge; duplicate pledge does not stack (1c over refused) |
| `probes/probe-eligibility-edges.seed1.ts` | `eggs` lot → receives receipt and 100,000c eligible; `quantity: 0` corn lot → 460,000c eligible / 276,000c base |
| `probes/probe-forged-release.seed1.ts` | forged `lienReleased`/`payoffReady`/`paid` args on `release_lien` and `sell_spot` rejected `VALIDATION_ERROR`; cash, quantity and state hash unchanged |

## Summary

- Anchors checked: 5
- Missing anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Runtime probes executed: 4 (small, capped; no 365-day tick loop)
- Unresolved blocker: none

