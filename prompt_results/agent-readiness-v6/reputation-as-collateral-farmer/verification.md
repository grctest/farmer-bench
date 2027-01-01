# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree. No `bun test`, no full check chain, no live model provider, and no fixed-seed dispatcher probe were run (no operator authorization).

## Audit configuration recorded

- Seed: `scenario-farm-year`; ruleset: `realism_v1`; opening scenario: `farm-year-1y`; horizon: 365 days (4 phases/day). This is the configuration referenced by any source-derived arithmetic; it was not executed in this pass.

## Prompt anchors (current occurrence check)

| Anchor | File present | Symbol present | Exported | Occurrences in `src/farmbench` (excluding JSON) | Evidence class |
|---|---|---|---|---|---|
| `src/farmbench/engine/reputation.ts#counterpartyReputationMultipliers` | yes | yes | yes | 7 | source-verified |
| `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` | yes | yes | yes | 19 | source-verified |
| `src/farmbench/engine/buyer-standing.ts#regulatorComplianceFactor` | yes | yes | yes | 2 | source-verified |
| `src/farmbench/engine/reputation.ts#recordDefaultReputation` | yes | yes | yes | 5 | source-verified |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 43 | source-verified |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | yes | 2 | source-verified |
| `src/farmbench/engine/reputation.ts#regulatorStandingView` | yes | yes | yes | 3 | source-verified |
| `src/farmbench/engine/reputation.ts#recordSaleReputation` | yes | yes | yes | 10 | source-verified |

Occurrence counts from `rg -o <symbol> src/farmbench --glob '!*.json' | wc -l`.

## Named helpers and live callers

| Helper | Live callers (files/lines) | Verdict |
|---|---|---|
| `counterpartyReputationMultipliers` | `buyer-standing.ts:149`; `consultation.ts:1834,1846,1860` | live |
| `buyerStandingBlock` | `markets-tool-sell-spot.ts:198,321`; `logistics.ts:1658`; `market-channels.ts:523`; `community.ts:585`; `markets.ts:192,1891`; `advanced-systems.ts:800`; `market-system.ts:1753`; `marketing-contracts.ts:1261` | live |
| `regulatorComplianceFactor` | `buyer-standing.ts:157,161` inside `getBuyerStanding` | live |
| `recordDefaultReputation` | `credit.ts:689` via `finance.ts:730` and `lender.ts:1346` (live credit defaults); `marketing-contracts.ts:1179` (buyer-default branch — marker has no writer) | live (credit); unreachable (buyer-default branch) |
| `regulatorStandingView` | `observe-views.ts:634,8837` (published in the observation tail) | live |
| `reputationServiceFeeMultiplier` | `consultation.ts:493,497`, `livestock/call-vet.ts:70`, `animal-care.ts:1710`, `input-market.ts:689`, `market-input-quote.ts:81` | live; not applied to agronomist or contractor |

## Registration / availability path checks

- `TOOL_REGISTRY` includes `communityToolEntries`, `consultationToolEntries`, `logisticsToolEntries`, `marketChannelsToolEntries`, `marketsToolEntries` (`src/farmbench/tools/registry.ts:31-203`).
- `providerVisibleTools` filters by `isAgentAdmitted`; `availableToolsForState` (registry.ts:1092) applies phase and optional `available`/`prerequisite` predicates; standing read tools use phase `*` and have no restricting predicate.
- `normalizeToolArgKeys` (`tools/registry-types.ts:354`) and `validateToolArgs` (`runner/tool-validation.ts:252`) run before `invokeTool` (`runner/dispatcher.ts:961`) and `invokeToolCore` (`:1124`).

## Fee/pricing arithmetic (source-derived, not runtime-probed)

| Rule | Source | Derived value |
|---|---|---|
| `reputationPriceMultiplier(score)` | `reputation.ts:103` | `round((0.95 + score/1000) × 1000)/1000`; 50→1.000, 85→1.035, 100→1.050, 0→0.950 |
| `reputationTermsMultiplier(score)` | `reputation.ts:109` | `round((0.90 + score/500) × 1000)/1000`; 50→1.000, 85→1.070, 100→1.100 |
| `reputationServiceFeeMultiplier(score)` | `reputation.ts:119` | `2 - price`; 50→1.000, 85→0.965, 100→0.950 |
| `recordSaleReputation(revenue)` | `reputation.ts:252-259` | `+2` if `revenueCents >= 50_000`, else `+1` |
| `recordDefaultReputation(lost)` | `reputation.ts:262-275` | `-25` (`-30` if `lostCents > 100_000`) |
| Trusted band threshold | `reputation.ts:90` | 85; a 50 start needs 18 × "+2" sales (or 35 × "+1") |
| Split-sale exploit | `logistics.ts:1725-1745,2092` | 18 × 500c partials of one 900,000c lot → +36 → 50→86 trusted; `transactionFeeCents` minimum defaults to 0 and `settle_elevator` applies no friction (REP-03) |
| Regulator compliance factor | `buyer-standing.ts:111,114-130` | weight 0.25; score 50→1.0000, 0→0.9875, 100→1.0125 |
| Landlord standing NAV | `scoring.ts:684-687` | `(landlordScore - 50) × 400c`; 100→+$200, 0→−$200 |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/community-welfare.md#Counterparty reputation` | yes (line 39) |
| `lat.md/community-welfare.md#Community standing` | yes (line 9) |
| `lat.md/compliance-trade.md#Chain audit and verification` | yes (line 63) |
| `lat.md/marketing-channels.md#Elevator and freight` | yes (line 77) |
| `lat.md/scoring.md#Settlement trust boundaries` | yes (line 73) |

## Key source reads (all `source-verified`)

- `src/farmbench/engine/reputation.ts` — score bounds, bands, multipliers, adjust/write paths, `regulatorStandingView`.
- `src/farmbench/engine/buyer-standing.ts` — alias folding, blended standing, `regulatorComplianceFactor`, `buyerStandingBlock`, `recordBuyerSale`.
- `src/farmbench/engine/consultation.ts` — specialists, `requestConsultation` fee multiplier (vet + nutritionist, not agronomist), standing bump, standing readouts, Night resolver.
- `src/farmbench/engine/contractor-capacity.ts` — allocation factor vs quote rate.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` — `reputationPriceMultiplier(counterpartyScore)`.
- `src/farmbench/tools/registry/logistics.ts` — `settle_elevator` block/standing/price/reputation write.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts` — `sell_spot` block and `destStanding.priceMultiplier`.
- `src/farmbench/tools/registry/market-channels.ts` — `sell_direct` block, `appeal_contract_default`, `get_market_standing`.
- `src/farmbench/tools/registry/community.ts` — `get_reputation`, `get_community`, `deliver_to_coop` block, `buyerStaffView`.
- `src/farmbench/engine/marketing-contracts.ts` — forward price multiplier, shortfall terms, buyer-default cascade, `restoreDefaultReputation`.
- `src/farmbench/engine/finance.ts`, `lender.ts`, `credit.ts` — live `recordDefaultReputation` calls.
- `src/farmbench/engine/market-system.ts` — priced standing helper, limit-order block/fill.
- `src/farmbench/engine/observe-views.ts` / `observe-alerts.ts` — `buyerTerms`, `reputation` tail, `regulatorStanding`, blacklist alerts.
- `src/farmbench/engine/scoring.ts` — `computeNav` and `landlordStandingCents`.
- `src/farmbench/engine/scenario.ts` / `runner/scenario-library.ts` — neutral reseed and horizons.

## Commands run (read-only)

- `rg -n <symbol> src/farmbench --glob '!*.json'` for every anchor and caller listed above.
- `sed -n` reads of the cited handler/engine ranges.
- `wc -l` on the target files.
- No `bun test`, no build/check chain, no `git` write.

## Summary

- Prompt anchors checked: 8; missing: 0; unexported: 0; zero-caller: 0.
- lat.md references checked: 8; unresolved: 0.
- Runtime probes: 0 (not authorized); runtime behaviour is **not re-probed**.
- Still-open re-audit items: REP-01 (narrowed to agronomist + contractor fees), REP-02 (band blacklist recovery), plus new REP-03…REP-07.


---

# Implementation verification (2026-12-31)

Re-ran against the current shared checkout after implementing REP-01 … REP-07.

## Commands run

- `timeout 180 bun test tests/unit/agent-readiness-v6-reputation-as-collateral-farmer.test.ts` → **21 pass, 0 fail** (REP-01 … REP-07 regressions).
- `timeout 180 bun test tests/unit/engine/buyer-standing-authority.test.ts` → **10 pass, 0 fail**.
- `timeout 180 bun test tests/unit/contractmarket-fixes-buyer-standing.test.ts` → **5 pass, 0 fail**.
- `timeout 180 bun test tests/contractor-quote.test.ts` → **18 pass, 0 fail**.
- `timeout 180 bun test tests/unit/engine/enh-slice-17.test.ts` → **14 pass, 3 fail**; the two regulator-standing contract tests pass, the three failures are in the unrelated donation standing cap (concurrently modified `community.ts` in this shared checkout).
- `timeout 180 bunx biome check --write <touched files>` then `timeout 180 bunx biome check tests/unit/agent-readiness-v6-reputation-as-collateral-farmer.test.ts` → clean for the new test; remaining formatter diagnostics in `observe-views.ts` / `markets.ts` originate from files concurrently edited in the shared checkout.
- `timeout 180 bun run lat-coverage` → repo-wide pre-existing failures (983 source files, 33 unanchored, 16 unreferenced, 12 duplicate, 472 test files unanchored). The new test file carries `@lat: [[unit#Unit test suite#agent-readiness-v6-reputation-as-collateral-farmer]]`; no new lat.md anchor is broken.

## Verification summary

- REP-01: agronomist fee 15,000→14,250 at standing 100; contractor `feeMultiplier(50)=1`, `feeMultiplier(100)=0.95`; published and charged rates agree.
- REP-02: band-blacklist buyer blocks with `enablingTool: 'rebuild_buyer_trust'`; `get_market_standing` exposes `band: 'blacklisted'`, `blacklistCause: 'band'`, `nextEnablingTool`; a paid rebuild restores blended score to 20 and clears the block; band alert emitted.
- REP-03: 18 × 50,000c partial sales and one 900,000c sale both move the buyer +2; zero/sub-milestone revenue moves nothing.
- REP-04: clean audited compliance year awards regulator +1; violation year does not; `nextEnablingTool` is `get_notices` (open violation) or `get_nmp_status` (clean).
- REP-05: standing events have unique ids, dedupe on replay, cap at 50 newest-first and survive the reload invariant.
- REP-06: `reputationSeed` carries prior standing and a recorded default into a fresh opening; `farm-career-2y` publishes a 730-day scenario.
- REP-07: `spotQuoteForLot` uses blended `getBuyerStanding(...).priceMultiplier`; delivery standing is folded identically to the settlement path.

No report-folder probes or full-suite runs were executed.
