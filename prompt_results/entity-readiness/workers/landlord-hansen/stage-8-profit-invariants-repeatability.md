# Stage 8 — Profit, invariants and repeatability

Verifies that a fixed-seed year reconciles through price/term changes and that standing persists into a second season.

## Evidence matrix

| Material claim | Public tool / action and schema | Registration / availability predicate | Handler and engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Standing persistence | read after tick/year | phase `*` | state.neighbours and reputation are immutable-style copies persisted through runTick | assertStateInvariants after every tick | invariants-community.ts:12,70,140,195 | get_community/get_reputation | NAV standing bucket | tick.ts#runTick:80-105; invariants-community.ts | source-verified |
| Price/term reconciliation | `trade_with_neighbour`, sale outlets | phase M/A/E | unit price from persisted standing; cash via applyCashLedger/sellSpotLot | Night settlement | ledger balance enforced | postings in observation | one posting per settlement | tools/registry/community.ts:734-739,903-940; ledger.ts#postLedgerEntry | source-verified (no full-year probe) |
| Scoring includes the relationship | `scoreFarmRun` | n/a | lease standing moves rent and rent renegotiation and is priced at 400¢/point **only if the generic `landlord` score moves**; named-lessor standing therefore never reaches NAV, and the opening lease is unbound | scoring slot in runTick | STANDING_CENTS_PER_POINT=400; donated points neutralized | environmentalQuality breakdown in observation | signed NAV adjustment once | scoring.ts#environmentalQualityBreakdown:336, #scoreFarmRun:930, :244 | source-verified (partial) |
| Economics | no fixed-seed run executed | n/a | source arithmetic only | n/a | n/a | n/a | no profitability claim | seed 1 / ruleset `standard` / default opening scenario / horizon 365 days (1 crop year) | not probed |

## Full trace

**Public tool/action and exact schema.** `get_community`/`get_reputation` can be called on any day; there is no second-season reset tool for standing, so standing is carried by state.

**Registration and availability.** `src/farmbench/tools/registry.ts#TOOL_REGISTRY:401` builder, `orderedTools` spread of `communityToolEntries` at `:194`; `TOOL_BY_NAME` uniqueness check at `:453`. `availableToolsForState():519` filters `toolsForPhase():502`; community entries declare `phase: 'M/A/E'` (or `'*'` for reads) and no `available`/`prerequisite`, so they are admitted in every open phase

**Dispatcher path.** `runner/tool-validation.ts#validateToolArgs:39` uses `validationInputSchema ?? inputSchema`; `registry-types.ts#normalizeToolArgKeys:311` mirrors snake_case ids at the invoke boundary; `runner/dispatcher.ts#invokeTool:805` → `#invokeToolCore:888` validates at `:1191`

**Handler and engine mutation.** lease standing moves rent and rent renegotiation and is priced at 400¢/point **only if the generic `landlord` score moves**; named-lessor standing therefore never reaches NAV, and the opening lease is unbound

**Scheduler/Night.** `engine/tick.ts#runTick:80` fixed order; `finance-system.ts#financeNight` runs `communityComplaintsNight` (incl. `applyCommunityComplaintEvents`/`resetFoodBankIntake` at `finance/lifecycle-night.ts:24,29`) and `inspectionLotteryNight` `runTick` calls `assertStateInvariants` at every phase boundary unless explicitly disabled on a validated Night-close cadence (`tick.ts:102-104`).

**Observation / ledger / NAV.** `engine/scoring.ts#environmentalQualityBreakdown:336` prices `state.neighbours[].standing` at `:397-410` with `STANDING_CENTS_PER_POINT = 400` (:244) and a separate landlord bucket at `:423`; `scoreFarmRun:930` consumes it `terminalSettlementPosting` only posts on the forced-liquidation basis, so holding runs book no extra final cash.

**Repeatability.** Source inspection shows standing and reputation are plain persisted fields with no year-2 reset; a repeated season path is structurally supported, but **no 365-day run was executed** and no profitability figure is claimed. `scoring.ts#environmentalQualityBreakdown:423` calls `landlordReputationKey(state)` with **no** `leaseId`, so it reads generic `landlord`, not `landlord-hansen`; `negotiation.ts#counterpartyKind:44` recognizes only `landlord` and classifies the named id as `unknown`

**Stage conclusion.** Technical support is partial (see findings); economic viability is **not verifiable** from this source-only audit.

## Stage verdict

**Partially functional; economics not verifiable.**

Gates: Exposed pass; Reachable pass; Executed pass; Effective partial; Observable pass; Settled partial; Repeatable not probed / economics not verifiable.
