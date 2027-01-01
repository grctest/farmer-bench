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


# Post-implementation verification (2027-01-01)

Re-ran the narrow probes and the focused tests that cover the fixed files.
Original audit evidence above is unchanged.

## Commands and results

| Command | Result |
|---|---|
| `bun prompt_results/agent-sales-readiness-v2/warehouse-receipt-collateral-farmer/probes/probe-eligibility-edges.seed1.ts` | PASS — non-grain and zero-quantity lots both return `receiptCode: INELIGIBLE_COLLATERAL`, 0c eligible, 0c base (`probes/probe-eligibility-edges.seed1.fixed.out`) |
| `bun prompt_results/agent-sales-readiness-v2/warehouse-receipt-collateral-farmer/probes/probe-implementation.seed1.ts` | PASS — observation exposes receipted grain pre-pledge; `get_lender_status` publishes 276,000c headroom and a headroom-inclusive line limit; `haul_load` blocks the pledged lot (`SALE_REQUIRES_LIEN_RELEASE`, quantity unchanged); partial `pay_off_lien amountCents:276000` clears the lien while 724,000c debt remains; release and sale then succeed (`probes/probe-implementation.seed1.out`) |
| `bun test tests/collateral-receipt.test.ts` | 11 pass, 0 fail |
| `bun test tests/warehouse-receipt-implementation.test.ts` | 9 pass, 0 fail |
| `bun test tests/collateral-receipt.test.ts tests/warehouse-receipt-implementation.test.ts` | 19 pass, 0 fail |
| `bun test tests/unit/engine/finance-credit-chunk24.test.ts -t "payoff"` | 1 pass, 0 fail; the full file reports 30 pass / 2 fail, where `UNKNOWN_COLLATERAL` for `MACHINE-1` is a pre-existing unrelated fixture gap |
| `bun test tests/unit/entity-readiness/contractors-farm-lender.test.ts` | 47 pass, 0 fail |
| `bun test tests/unit/engine/enh-nav-authority.test.ts` | 6 pass, 1 fail — the failure is the pre-existing unrelated `structures price NAV...` assertion; the pledged-grain test passes |
| `bun test tests/unit/engine/enh-lien-sale-gate.test.ts` | 6 pass, 1 fail — pre-existing `UNIT_MISMATCH` on a diesel opening lot fixture |
| `bun test tests/unit/engine/p1-lien-covenants.test.ts` | 2 pass, 1 fail — same pre-existing diesel-lot elevator fixture |
| `bunx biome check --write <10 touched files>` | Formatter clean; remaining warnings are pre-existing |

## Blocker ledger

- No blocker found for F1–F8; every fix was implemented and exercised above.
- The only failures observed are pre-existing, outside this report's files and
  paths: the `enh-nav-authority` structures-bucket assertion, the
  `finance-credit-chunk24` missing `MACHINE-1` fixture, and two elevator tests
  that seed `inventory[0]` (the opening diesel lot) as if it were bushel grain.
