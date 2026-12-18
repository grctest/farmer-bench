# Verification — forward marketing contract audit

## Method

1. Read the prompt in full, then read all non-test `lat.md/*.md` design docs (focus: `finance.md`, `finance-night.md`, `information-programs.md`, `events-markets.md`, `enterprise-economics.md`, `marketing-channels.md`, `scoring.md`, `invariants.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`) plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish status.
2. Re-derived current behavior from `src/` only: `TOOL_REGISTRY` assembly → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → generated/`validationInputSchema` → dispatcher `invokeToolCore` → handler → engine mutation → `createMarketSystem`/Night → observation → ledger/scoring → `assertStateInvariants`.
3. Searched for callers of every named helper in the prompt and of the helper constants named in the stage docs. A helper/constant/notice without a live caller is reported as dead, not as an implemented loop.
4. Consulted the pre-existing report in this folder **only after** forming findings; finding IDs FWD-A…D there and FWD-01…04 in the prompt's notes are historical leads.

## Evidence-class discipline

| Class | Used for |
|---|---|
| **source-verified** | Every current finding and every "implemented/live" claim below; derived from the files cited in each stage document. |
| **committed-artifact** | The fact that `CHANGELOG.md` and `lat.md/*.md` publish the intended mechanics; these are dated intent, not proof of today's behavior. No golden/reference artifact was used to claim runtime success. |
| **runtime-probed** | **Not used.** No fixed-seed dispatcher probe, no test command, no model provider. |
| **historical** | Prior report IDs (FWD-A…D) and prompt caveats (FWD-01…04) before re-derivation. |

Source-derived arithmetic was used only to establish structural impossibility/contradiction (e.g. an invariant status whitelist that excludes a status the writer persists). It is **not** used to claim a dispatcher path succeeds.

## Runtime status

- Fixed-seed dispatcher probe: **skipped** (no explicit operator authorization in this run).
- Tests: **not run** (operator forbids `bun test`, CI and all test harnesses).
- Model provider / LLM API: **not invoked**.
- Therefore **no success path is claimed as runtime-probed**. All "reachable/executed" statements are source-derived structural claims, and economic viability remains **Not verifiable**.

## Symbol → live caller spot-check (source-verified)

| Symbol | Live caller(s) | Result |
|---|---|---|
| `signForwardContract` | `tools/registry/markets.ts#sign_marketing_contract` | live |
| `settleDueForwardContracts` | `engine/market-system.ts#createMarketSystem` (every phase) | live |
| `settleDueCollections` | `engine/marketing-contracts.ts#settleDueForwardContracts` | live |
| `contractSettlementCents` | `tools/registry/markets-specialty.ts` only | live but **specialty-only**, not forward delivery (see FWD-2026-08) |
| `CONTRACT_FALLBACK_FACTOR` | `crop-completion-harvest.ts`, `crop-zone-commit.ts`, `observability.ts`, `timing-curves.ts#ipBackedContractFactor` | live |
| `priceHtaContract` | `tools/registry/markets.ts#price_hta` | live |
| `createInsurancePolicy` / `indemnityCentsFromPolicy` | `registry/insurance.ts`, `finance/insurance-night.ts` | live |
| `optionPremiumCentsPerUnit` / `shouldExerciseOption` / `settleOptionPosition` | `registry/advanced-systems.ts`, `financial-lifecycle.ts` | live |
| `createNegotiationSession` | `registry/advanced-systems.ts` | live |
| `futuresSettlementEntries` / `FUTURES_INITIAL_MARGIN_RATE` | `market-system.ts`, `registry/markets.ts`, `registry/quotes.ts` | live |
| `reputationPriceMultiplier` / `reputationTermsMultiplier` / `reputationServiceFeeMultiplier` / `recordDefaultReputation` | `buyer-standing.ts`, `credit.ts`, `consultation.ts`, `marketing-contracts.ts` | live |
| `checkLenderCovenants` | `finance/lending-night.ts#covenantsNight` ← `finance-system.ts` | live |
| `lienSaleGuard` | delivery loop in `settleDueForwardContracts` plus every consumed-lot sale tool | live |
| `namedDeadlines` / `daysUntilYearDay` | `observe-alerts.ts` → observation | live |
| `postLedgerEntry` / `computeNav` / `assertStateInvariants` | ledger callers, `lending-night.ts`, `runTick`, dispatcher, snapshot storage | live |
| `isExcusedContractStatus` / `EXCUSED_CONTRACT_STATUSES` | only `tools/registry/advanced-systems.ts` and `marketing-plan.ts` — **not** `state/invariants.ts` | contradiction → FWD-2026-01 |
| `contract_buyback_lien` | writer only (`marketing-contracts.ts:1421`) and cleanup (`:850`); no consumer | orphan → FWD-2026-06 |

## What was checked but found consistent

- Single registration and unique names: `TOOL_REGISTRY` is assembled once and `TOOL_BY_NAME` throws on duplicates; `get_contract_terms`, `sign_marketing_contract`, `price_hta`, `appeal_contract_default`, `roll_forward_contract`, `cancel_forward_contract`, `claim_force_majeure` each appear once.
- `get_contract_terms` derives spot per contract crop via `marketCrop(contract.cropId)`; no caller-supplied price/rate/premium/deadline is read.
- `signForwardContract` ignores the caller base price when a market quote exists (`NO_MARKET_QUOTE` otherwise) and clamps min-price floor and basis to `FORWARD_TERM_BANDS`.
- `settleDueForwardContracts` prices delivery from persisted contract price/state quote, applies `getBuyerStanding` from state, per-lot grade via `qualityAdjustedPriceCents`, and uses `payOrAccrue` so a shortfall cannot mint/destroy cash.
- Deferred-pay posting uses balanced ledger entries (`cash`/`marketing`/`receivables`) and `receivables` is included at par in `computeNav`; `deferredSaleClawbackCents` is applied at terminal settlement.
- Market prices are floored at 1 cent by `stepMarketPrices`, so the generated `get_contract_terms` offer price cannot throw on a normal catalog crop.
- `scoreEventResponse` is not treated as a payout; no event-response path posts forward-contract cash in the audited source.

## Limitations

- No proof that any public dispatcher call succeeds, that the 365-day run reaches terminal state without harness faults, or that the strategy is profitable.
- Source comments and doc prose were used to identify intent; where they conflict with code, the code is authoritative and the conflict is reported.
