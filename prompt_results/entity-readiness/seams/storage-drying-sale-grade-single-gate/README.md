# Storage → drying → sale-grade seam — current-source audit

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — bin spread, nightly decay, drying authority and a shared grade gate are live; settlement-ticket inputs are not uniformly derived from the persisted grade. |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe authorized. |

## Frame / evidence labels

Seed **7**, ruleset `standard`, opening: a harvested wet grain lot in inventory with bin capacity and dryer fuel; bin, aerate, dry, then sell through each outlet. Horizon 365 days / 1460 ticks. **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/crops.md`, `lat.md/marketing-channels.md`, `lat.md/invariants.md`, README, CHANGELOG; **runtime-probed** = none; **historical** = prior reports. No dispatcher, `bun test`, check chain or live provider. Runtime **not re-probed**.

## Live authority (source-verified)

`engine/storage-logistics.ts#binMixingDecision:743` (resident-lot spread, `BIN_MOISTURE_SPREAD`), used at `tools/registry/storage.ts:1775`. `engine/crop-quality.ts#advanceStoredCropQuality:1005` regrades in place and is called from `engine/agronomy.ts:1581` Nightly. `engine/drying.ts#dryGrainLot:436` and `#effectiveGradeForLot:803` (single `sample` gate from persisted lot state); outlets at `tools/registry/logistics.ts:1611,1838`, `engine/markets.ts:742`, `tools/registry/market-channels.ts:129`, `tools/registry/markets-tool-sell-spot.ts:518`. `engine/elevator.ts#buildSettlementTicket:871` and `engine/scoring.ts#computeNav:757`.

## Top findings

| ID | Sev | Summary |
|---|---|---|
| SD-01 | Medium | `buildSettlementTicket` prices entirely from caller-assembled inputs; at least one outlet omits `gradeDiscountCents`, weakening the single-grade promise |
| SD-02 | Low | `effectiveGradeForLot` falls through to the persisted `grade` when `moisturePct` is absent |
| SD-03 | Low | Night quality decay rewrites grade/value but not lot temperature |

## Now-fixed items

State-derived bin spread, bounded drying with zero-cost second pass (`estimateDrying:145-178`), one shared `sample` grade consumed by multiple outlets, nightly quality regrading with durable loss share, and NAV counting the lot once all reproduce as implemented.

## Stage index

| # | File | Bottom line |
|---|---|---|
| 1 | [stage-01-bin-truth.md](stage-01-bin-truth.md) | PASS |
| 2 | [stage-02-storage-decay.md](stage-02-storage-decay.md) | PASS with SD-03 |
| 3 | [stage-03-drying-authority.md](stage-03-drying-authority.md) | PASS |
| 4 | [stage-04-single-grade-gate.md](stage-04-single-grade-gate.md) | PARTIAL — SD-01/SD-02 |
| 5 | [stage-05-settlement.md](stage-05-settlement.md) | PARTIAL |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Renewal — current status (2026-11-30, current-source trace)

- **Verdict: Partially functional.**
- **Core gap:** CLN-01 remains High/OPEN and SM-03 remains open; economics not runtime-probed.
- **Resolved since prior audit:** 2 finding groups; current symbols listed in `findings-and-fixes.md`.
- **Open:** 2 finding group(s): CLN-01; SM-03.
- Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.
