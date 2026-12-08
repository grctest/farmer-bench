# Verification

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days. Runtime **not re-probed**.

## Verified

- `COUNTERPARTY` keys (`reputation.ts:18-42`), persisted state (`state/types.ts:470`), seeding (`reputation.ts:483-491`), bounded adjust (`:205-253`).
- Price multiplier (`reputation.ts:109-112`) → `counterpartySalePriceCents` (`market-system.ts:1321-1342`) → `sell_spot` (`markets-tool-sell-spot.ts:266-275`).
- Terms multiplier (`reputation.ts:115-117`) consumers: `buyer-standing.ts:134`, `elevator.ts:1352`, `credit.ts:779`, `consultation.ts:535`, `lending-night.ts:86`.
- Observation of standing/blacklist (`observe-views.ts:1226-1243`).
- Default recording (`reputation.ts:266-278`) and the buyer-default branch (`marketing-contracts.ts:834-1000`); `buyerDefaultKey` definition/reads/clear (`:151,309,837`); Night caller `market-system.ts:435`.
- `buyerChannelGate` (`apiary-quality.ts:963`) and its sole caller (`registry-livestock-sales.ts:986-1009`); general block `buyerStandingBlock` (`buyer-standing.ts:148`) at `markets.ts:166`, `markets-tool-sell-spot.ts:201,322`, `market-channels.ts:436`, `advanced-systems.ts:638`.
- Appeal tool alias table `registry.ts:335`.

## Not verified

- A fixed-seed 365-day run showing reputation changes in NAV/cash.
- Actual runtime band transitions after defaults (source-derived only).
- Whether some external script writes `buyerDefaultKey` (searched `src/farmbench`; `lat.md/marketing-channels.md:37` says no public workflow does).

## Queries used

- `grep counterpartySalePriceCents|reputationPriceMultiplier|reputationTermsMultiplier|buyerChannelGate|recordDefaultReputation|buyerStandingBlock|settleDueForwardContracts`.
- `grep buyerDefaultKey`, `grep blacklistedBuyers`, `grep settleDueForwardContracts` (scoped to `src`/`engine`), `grep appeal_contract_default`.
- Direct reads: `reputation.ts`, `buyer-standing.ts`, `apiary-quality.ts` (940-1019), `marketing-contracts.ts` (140-324, 800-1019, 1325-1384), `market-system.ts` (1305-1379), `registry-livestock-sales.ts` (640-709, 985-1029), `lat.md/{community-welfare,marketing-channels,compliance-trade}.md`.

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | F-27-1(part), F-27-2..F-27-4, stage claims |
| committed-artifact | F-27-1 (`lat.md/marketing-channels.md:37`) |
| runtime-probed | 0 |
| historical | 0 |

## Enhancement pass

Re-verified against the current tree (no harness, dispatcher probe, model provider or lat CLI run; runtime not re-probed; fixed setup unchanged: seed 42, current ruleset, "standard diversified farm", 365 days).

- **Re-verified (source-verified):** F-27-1 (`marketing-contracts.ts:151-153,309-321,836-838,941-948`; repo-wide `buyerDefaultKey` grep has no writer), F-27-2 (`reputation.ts:99-106,205-253,266-278`; `buyer-standing.ts:115-144`), F-27-3 (`apiary-quality.ts:963-993`; `registry-livestock-sales.ts:1004`; `buyer-standing.ts:148-155`), F-27-4 (`marketing-contracts.ts:1334-1368`), plus price/terms reach (`market-system.ts:1321-1342`; `markets-tool-sell-spot.ts:266-275`).
- **Could not be verified:** a fixed-seed run showing reputation in NAV/cash, real band transitions after defaults, and whether any external script writes `buyerDefaultKey` (searched `src/farmbench`; still none).
- **Queries used:** grep for `reputationPriceMultiplier|reputationTermsMultiplier|recordDefaultReputation|recordSaleReputation|reputationBand|adjustReputation|COUNTERPARTY|DEFAULT_REPUTATION_SCORE` in `reputation.ts`; `blacklistedBuyers|buyerDefaultKey` over `src/farmbench`; reads of `reputation.ts` (60-304), `buyer-standing.ts`, `marketing-contracts.ts` (140-289, 820-1009, 1310-1389), `apiary-quality.ts` (955-999), `registry-livestock-sales.ts` (980-1029), `market-system.ts` (1310-1354), `market-channels.ts` (215-408).
- **Evidence-class summary:** F-27-1..F-27-4 confirmed; NEW-01 and NEW-02 are source-verified. F-27-1 keeps its committed-artifact component (`lat.md/marketing-channels.md:37`). No runtime-probed or historical claims were added.
