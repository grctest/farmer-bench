# Verification

Re-derived 2026-12-29 against the current `src/` and `lat.md/` tree, with
fixed-seed (`--seed 1`) dispatcher probes. This run overwrote the earlier
static-only report.

## Source symbol anchors

| Anchor | File present | Symbol present | Identifier occurrences in `src/farmbench` | Live caller chain |
|---|---|---|---|---|
| `src/farmbench/engine/reputation.ts#reputationPriceMultiplier` | yes | yes | 16 | `buyer-standing.ts:115,189`, `market-sale-paths.ts:801`, `reputation.ts:187` |
| `src/farmbench/engine/reputation.ts#reputationTermsMultiplier` | yes | yes | 12 | `buyer-standing.ts:192`, `marketing-contracts.ts:1476`, `markets.ts:1901`, `credit.ts:921`, `elevator.ts:1284`, `consultation.ts:637` |
| `src/farmbench/engine/reputation.ts#COUNTERPARTY` | yes | yes | 129 | seed graph + `buyer-standing.ts`, `market-system.ts`, `markets-tool-sell-spot.ts`, `community.ts`, `markets.ts` |
| `src/farmbench/engine/reputation.ts#recordDefaultReputation` | yes | yes | 5 | `credit.ts:689` (lender), `marketing-contracts.ts:1179` (unreachable buyer-default branch) |
| `src/farmbench/engine/market-system.ts#counterpartySalePriceCents` | yes | yes | **1 (declaration only)** | **no `src/` caller** — test only (`tests/unit/engine/p2-observation-market-paths.test.ts`) |
| `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` | yes | yes | 6 | `market-system.ts:569` on every phase tick |
| `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` | yes | yes | 19 | `markets-tool-sell-spot.ts:198,321`, `market-channels.ts:523`, `markets.ts:192,1891`, `community.ts:585`, `logistics.ts:1658`, `advanced-systems.ts:800`, `marketing-contracts.ts:1261` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | 23 | `tools/registry/observe.ts` (`get_observation`) |
| `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices` | yes | yes | 3 | `observe-views.ts:2988` |

Additional anchors verified while tracing:

- `observe-views.ts#buildSalesObservationSlices` — `buyerStanding` at 2608,
  `contracts` at 2812, `buyerTerms` at 2970.
- `buyer-standing.ts#getBuyerStanding` (line 144) — 37 occurrences; read by every
  sale and read tool.
- `marketing-contracts.ts#signForwardContract` (line 451) — called from
  `tools/registry/markets.ts:1019`.
- `state/invariants.ts` contract reconciliation (lines 1945, 2048) — the wet-lot
  invariant failure.
- `tools/registry.ts:613` — required `get_reputation` args (`counterpartyId`).
- `tools/tool-codes.ts` — `BUYER_BLACKLISTED` absent (dispatcher rewrites to
  `HARNESS_ERROR`).

## Tools probed (seed 1)

`get_observation`, `get_standing`, `get_reputation`, `get_market_standing`,
`get_contract_terms`, `get_contract_settlement`, `sell_spot`,
`sign_marketing_contract`, `appeal_contract_default`, `plant_field`,
`harvest_field`, `configure_machine`, `end_day` — all exposed and dispatched.

## Fixed-seed probes

| Script | Output | Key result |
|---|---|---|
| `run/probe-reputation-loop.ts` | `run/probe-reputation-loop.output.txt` | observation prunes `buyerStanding`/`contracts`; `get_reputation {}` rejected; sale moves score 50 → 52; `sell_spot` pays downside (449c) but clamps upside (460c); score 0 blocks `sell_spot`; persisted blacklist blocks `sell_spot` and turns `sign_marketing_contract` into `HARNESS_ERROR` |
| `run/probe-contracts-default.ts` | `run/probe-contracts-default.output.txt` | forward delivery reprices with score (423,000c vs 444,000c); shortfall terms move penalty (473,000c vs 471,000c); deferred-pay collects with no default; buyer default unreachable; wet-lot delivery throws the contract invariant |
| `run/probe-season.ts` | `run/probe-season.output.txt` | fixed-seed 365-day season (see [08-settlement-and-evidence.md](08-settlement-and-evidence.md)) |

## Commands

```sh
bun prompt_results/agent-sales-readiness-v2/27-buyer-reputation-farmer/run/probe-reputation-loop.ts
bun prompt_results/agent-sales-readiness-v2/27-buyer-reputation-farmer/run/probe-contracts-default.ts
bun prompt_results/agent-sales-readiness-v2/27-buyer-reputation-farmer/run/probe-season.ts
```

## `lat.md` references resolved

- `lat.md/community-welfare.md#Counterparty reputation`
- `lat.md/marketing-channels.md`
- `lat.md/compliance-trade.md`
- `README.md`

## Summary

- Anchors checked: 10
- Missing anchors: 0
- Zero-caller anchors: 1 (`market-system.ts#counterpartySalePriceCents`)
- Runtime probes: 3 (fixed seed 1)
- Unresolved `lat.md` references: 0

## Implementation verification (2026-12-30)

Re-verified against the corrected tree. The original audit anchors above are
kept as historical evidence; the live anchors moved as noted below.

### Commands run and results

| Command | Result |
|---|---|
| `bun test tests/unit/sales-readiness-buyer-reputation.test.ts` | 8 pass / 0 fail (F1/F2, F3/F4, F5, F6, F7, F8, F9, F10 regression coverage) |
| `bun prompt_results/agent-sales-readiness-v2/27-buyer-reputation-farmer/run/probe-reputation-loop.ts` | `OBS_DAY1`/`OBS_WITH_LOT` include `buyerStanding` (salesChars 9668 / 9894 ≤ 10,000); `PRICE_EFFECT` 25→449c, 50→460c, 75→471c, 100→483c with rising cash; `READ_TOOLS` `get_reputation {}` OK, `get_market_standing.buyers` present; `PERSISTED_BLACKLIST` returns `BUYER_BLACKLISTED`; `CALLER_PRICE` returns `INVALID_SALE / CALLER_PRICING_IGNORED` |
| `bun prompt_results/agent-sales-readiness-v2/27-buyer-reputation-farmer/run/probe-contracts-default.ts` | `FORWARD_DELIVERY` 50→481,000c / 100→507,000c; `FORWARD_SHORTFALL` 473,000c vs 471,000c; `WET_LOT_FORWARD_DELIVERY` settles with `979.75 + 20.25 = 1000`, `crashed:false` |
| `bun test tests/unit/observation-completeness-sales.test.ts` | 9 pass / 0 fail |
| `bun test tests/unit/v6-coop-hedging-farmer.test.ts` | 8 pass / 0 fail (includes `M-01 get_reputation` no-arg and `M-03` buyer default) |
| `bun test tests/unit/v6-contract-derivatives-marketer.test.ts` | 12 pass / 0 fail (includes wet-lot reconciliation and low-standing buyer default) |
| `bun test tests/unit/engine/p2-observation-market-paths.test.ts` | 10 pass / 1 pre-existing failure unrelated to this report (`marketReport` gained `basis`/`settlementInput` from a concurrent edit) |
| `bunx biome check <all touched files>` | no errors (7 warnings from pre-existing code) |
| `bun test tests/standing-pricing.test.ts` | blocked at import time by a concurrent tree edit (`settings.ts → runner/perturbation.ts → tools/registry.ts` cycle); not caused by this report's files |

### Symbol anchors after the fixes

- `engine/market-sale-paths.ts#SettledLotPricingInput.counterpartyPriceMultiplier`
  and `settledLotPriceCents` apply standing after the lot-value cap.
- `engine/markets.ts#counterpartySalePriceCents` is the live quote authority
  (called by `tools/registry/markets-tool-sell-spot.ts`); `engine/market-system.ts`
  re-exports it.
- `engine/marketing-contracts.ts#signForwardContract` calls `buyerStandingBlock`
  and applies `termsMultiplier` to the forward premium and signing fees;
  `settleDueForwardContracts` writes the `buyer_default:` marker via
  `buyerSolvencyFailed` and caps wet-lot tender.
- `engine/observe-views-slices.ts` keeps `buyerStanding` and `contracts` in the
  floor and prunes `gradeDiscountLadder` first.
- `tools/tool-codes.ts` registers `BUYER_BLACKLISTED`.
- `tools/registry/market-channels.ts#get_market_standing` publishes `buyers`.
- `tools/input-schema-fallbacks.ts` types the rejected sale-price aliases as
  numeric so the caller-price guard is reachable.
