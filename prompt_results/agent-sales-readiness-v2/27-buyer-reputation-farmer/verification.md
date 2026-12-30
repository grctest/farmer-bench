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
