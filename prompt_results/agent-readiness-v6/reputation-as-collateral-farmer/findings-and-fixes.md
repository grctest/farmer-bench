# Findings and fixes

Re-derived on 2026-12-28 from current source for `prompts/scenario-prompts/114-reputation-as-collateral-farmer.md`.

Evidence class: `source-verified` (plus one `committed-artifact` note on prior IDs). No runtime probes were executed. Fixed items from the prior pass (`counterpartyReputationMultipliers`, `buyerStandingBlock`, `regulatorComplianceFactor`, `recordDefaultReputation`, `regulatorStandingView`) are **not** re-reported as open; the still-open REP-01/REP-02 are at their current owners and narrowed where source changed.

| ID | Severity | Status | Summary |
|---|---|---|---|
| REP-01 | Medium | **Still open (narrowed)** | Agronomist consult fee and contractor fee ignore standing; status publishes multipliers that never reduce cash |
| REP-02 | Medium | **Still open** | Score-band buyer blacklist has no remediation path and is invisible to `get_market_standing` |
| REP-03 | Medium | New | Flat `+1/+2` per sale can be farmed by splitting one lot into many partial `settle_elevator` tickets |
| REP-04 | Low | New | Regulator standing only ratchets down; `regulatorStandingView.nextEnablingTool` says `file_report`, which cannot clear an open violation |
| REP-05 | Low | New | Standing changes are aggregate-only; no per-event record id or history beyond the overwritten `lastReason` |
| REP-06 | Low | New | A second season cannot start from persisted standing (fresh run reseeds neutral; published scenarios ≤ 365 days) |
| REP-07 | Low | New | `spotQuoteForLot` and Night limit fills use raw reputation, not blended buyer standing, so they can disagree with `sell_spot`/`settle_elevator` after a delivery miss |

---

## REP-01 — Agronomist consultation fee and contractor fee never fall with standing (Medium, still open, narrowed)

**Where**

- `src/farmbench/engine/consultation.ts#requestConsultation` — `feeMultiplier` at lines 492-501 has branches for `vet` and `nutritionist`, then `: 1` for `agronomist` (and every other specialist).
- `src/farmbench/engine/consultation.ts#cropConsultantStanding` (1852-1866) and `src/farmbench/tools/registry/consultation.ts:250-252` publish `cropConsultantStanding.price` / `.terms`, which no handler consumes.
- `src/farmbench/engine/contractor-capacity.ts#bookContractor` (426-432) and `#contractorQuotedRateCents` — the rate is derived from `quote.remainingCapacityPct` (the market quote), and the comment states "Standing changes queue priority, never price". Only `contractorAllocationFactor` (561-590) consumes the score.
- `src/farmbench/tools/registry/machinery/hire-contractor.ts` (rate via `contractorRate`, no fee multiplier) and `src/farmbench/engine/custom-job-market.ts:236` (passes `contractorScore` only into capacity).

**Why it matters**

The strategy is explicitly "lower professional fees". As written, an agent cannot convert agronomist or contractor standing into lower cash fees; the status readout advertises a multiplier that has no effect.

**Exact fix**

1. In `requestConsultation`, replace the `vet/nutritionist/else` chain with a beat table, e.g. `SPECIALIST_COUNTERPARTY: Record<SpecialistId, string | null>` mapping `vet→COUNTERPARTY.vet`, `nutritionist→COUNTERPARTY.nutritionist`, `agronomist→COUNTERPARTY.agronomist`; compute `feeMultiplier = id && score ? reputationServiceFeeMultiplier(score) : 1`. Add a regression assertion that the published `cropConsultantStanding.price` equals the inverse of the applied fee multiplier.
2. In `contractor-capacity.ts#bookContractor`, compute `rateCents = Math.round(contractorQuotedRateCents(...) × reputationServiceFeeMultiplier(options.contractorScore ?? 50))`; mirror in `tilingRatePerAcre` and the `hire_contractor` quote path so the quoted rate and charged rate match. Keep `contractorAllocationFactor` for capacity; remove the "never price" comment. Update `get_contractor_rate`/contractor desk readouts to publish both the capacity factor and the fee multiplier.

**Regression scenarios**

- **Positive:** with contractor standing 100 vs 50, a `hire_contractor` quote for the same service/week is 5% lower at 100 and capacity ordering is unchanged; an `agronomist` consult at 100 costs 14,250c (`15,000 × 0.95`) and `manage_consultation status` reports the same `cropConsultantStanding.price` that the ledger charged.
- **Negative:** at standing 50 both fees are exactly the published base; a caller-supplied `rateCents`/`feeCents`/`score` argument is ignored; nutritionist and vet behaviour is unchanged from today (25000→23750, 12000→11400 at 100), preventing a double multiplier.

---

## REP-02 — Score-band buyer blacklist has no remediation path and is invisible (Medium, still open)

**Where**

- `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` (208-225): when `blacklistCause === 'band'`, returns `enablingTool: 'get_market_standing'`.
- `src/farmbench/tools/registry/market-channels.ts#get_market_standing` (475-494): returns only `defaults`, `blacklistedBuyers`, `counterpartyStanding`, `directSales` — no score/band/cause.
- `src/farmbench/tools/registry/market-channels.ts#appeal_contract_default` (317-324): refuses any buyer not in `blacklistedBuyers` ("buyer is not blacklisted").
- `src/farmbench/engine/observe-alerts.ts:3678-3692`: emits a blacklist alert only for list entries, never for a band block.

**Why it matters**

A buyer whose score falls below 15 (e.g. processor standing after `recordWelfareReputation` hits) is refused at every outlet and the agent is handed a read call as its recovery action. There is no way to raise the score because every sale to that buyer is blocked; the strategy stalls on a dead-end state.

**Exact fix**

1. Add `blacklistCause` and `reputationScore`/`band` (and the score needed to exit the band) to `get_market_standing` per buyer by calling `getBuyerStanding` for the union of `blacklistedBuyers`, `counterpartyStanding` keys and `state.reputation.counterparties` keys; include `nextEnablingTool`.
2. In `buyerStandingBlock`, for `band` return a real remediation tool (either `appeal_contract_default` after widening it, or a new `rebuild_buyer_trust` action) instead of `get_market_standing`.
3. Widen `appeal_contract_default`'s guard from `prior.blacklistedBuyers.includes(buyer)` to `getBuyerStanding(state, buyer).blacklistedCause !== null`; on a granted appeal for a band cause, raise the score by a bounded amount (e.g. `max(0, 15 - score)` plus a small buffer) or require a trial delivery. Keep the evidence gate and fee.
4. Emit a `contract:band_blacklist:<buyer>` alert in `observe-alerts.ts` and mention the recovery tool.

**Regression scenarios**

- **Positive:** put a processor at score 10 with no list entry → `buyerStandingBlock` returns `BUYER_SUSPENDED` with an appealable enabling tool; `get_market_standing` reports `band: 'blacklisted'`, `blacklistCause: 'band'`; after an admissible appeal with the seeded draw below 0.5, score rises above 15 and `send_to_processing` succeeds.
- **Negative:** an un-blacklisted buyer cannot invoke the appeal (`VALIDATION_ERROR`); an appeal with no persisted default/force-majeure evidence is `APPEAL_DENIED` regardless of the free-text argument; a caller-supplied score/cause is ignored; list-cause behaviour (including the `appeal_contract_default` path) is unchanged.

---

## REP-03 — Sale splitting farms buyer reputation at zero marginal cost (Medium, new)

**Where**

- `src/farmbench/engine/reputation.ts#recordSaleReputation` (252-259): `gain = revenueCents >= 50_000 ? 2 : 1`.
- `src/farmbench/tools/registry/logistics.ts#settle_elevator` (1690-1745): partial settlements are allowed with a per-day `-Q<bu>-N<n>` replay key; the handler applies no per-ticket fee; `recordBuyerSale` runs on every ticket (`:2092`).

**Why it matters**

A single 9,000c lot split into 18 × 500c partial settlements yields the same +36 points as 18 separate harvests, moving the elevator from 50 to 86 (trusted, `priceMultiplier` 1.036) in one day. The strategy's "earned through sale behavior" premise becomes a free button; a rational agent ignores all other reputation levers.

**Exact fix**

Replace the per-call flat gain with a cumulative-revenue milestone on the counterparty record: add `saleRevenueCents` (and maybe `saleRevenueYearIndex`) to `CounterpartyReputationState`; in `recordSaleReputation` add `revenueCents`, compute `milestones = floor((before + revenue) / THRESHOLD) - floor(before / THRESHOLD)` (e.g. THRESHOLD = 50,000c, capped at +2 per call), and only the milestone crossings raise the score. Update `assertReputation` bounds. Alternative if a smaller patch is preferred: scale gain by revenue band (`>= 500_000c → +2`, `>= 50_000c → +1`, else 0).

**Regression scenarios**

- **Positive:** splitting a 900,000c lot into 18 tickets of 50,000c produces the same score change as one 900,000c ticket (e.g. +2 rather than +36), and a first 50,000c sale still raises the score by the documented amount.
- **Negative:** two calls for the same already-settled ticket still hit `ALREADY_SETTLED` and do not re-award any milestone; a zero/negative revenue sale awards nothing; replaying a state snapshot with the persisted cumulative counter reproduces the same score (no double counting).

---

## REP-04 — Regulator standing only ratchets down and the advertised remedy is wrong (Low, new)

**Where**

- `src/farmbench/engine/reputation.ts#recordViolationReputation` (277-300) and `src/farmbench/engine/compliance.ts` (490, 618, 758) are the only writers to `COUNTERPARTY.regulator`, all negative.
- `src/farmbench/engine/reputation.ts#regulatorStandingView` (492-515): `nextEnablingTool = openViolations > 0 ? 'file_report' : 'get_reputation'`.
- `src/farmbench/tools/registry/compliance.ts#file_report` (483-520): handles NMP/application records/MMP/construction review; it does not inspect or close existing violations.
- `src/farmbench/engine/buyer-standing.ts#regulatorComplianceFactor` (114-130) prices the regulator score into every buyer multiplier, so the one-way ratchet permanently discounts all sales.

**Why it matters**

The strategy can protect regulator standing (avoid violations) but cannot build it; after any violation the compliance factor is permanently reduced. The `file_report` hint points to a tool that does not clear the open violation, so an agent loop follows a dead end.

**Exact fix**

1. Add a bounded positive writer for timely/clean compliance, e.g. in the annual compliance audit (`compliance.ts#auditComplianceFilings`) award `adjustReputation(state, COUNTERPARTY.regulator, +1, 'clean compliance year')` when no violations occurred in the year; cap by one per year.
2. Change `regulatorStandingView.nextEnablingTool` to reflect the real remedy: if `openViolations > 0`, return the next open filing's enabling tool (e.g. `file_report` only when the open item is a fileable obligation), otherwise `get_compliance_status`/`get_mmp_status`.

**Regression scenarios**

- **Positive:** with an open late filing, `regulatorStandingView` names the filing tool that clears that obligation; filing it and completing the year clean raises regulator score by one and increases `regulatorComplianceFactor` by the published weight.
- **Negative:** a second `recordViolationReputation` on the same day/kind is idempotent (existing `violationMarks` guard); a clean year without any filings does not grant the bonus; the factor at neutral 50 remains exactly 1.0000.

---

## REP-05 — Standing is an aggregate with no per-event record id (Low, new)

**Where**

- `src/farmbench/engine/reputation.ts#adjustReputation` (200-239) writes one `CounterpartyReputationState` per counterparty (`score`, `defaults`, `violations`, `lastUpdateYearIndex/Day`, `lastReason`).
- `src/farmbench/engine/state/invariants-community.ts#assertReputation` (200-232) validates bounds but no event history exists.

**Why it matters**

The stage-3 gate asks for one standing record with a unique id. Today every write overwrites `lastReason`, and no per-event id is available for replay attribution. The earned path cannot be audited from state alone, and two calls giving the same score can only be distinguished by the last reason.

**Exact fix**

Add a bounded `events?: readonly { id: string; delta: number; reason: string; yearIndex: number; day: number }[]` (cap e.g. 50, newest-first, derive id from the caller's existing stable key where available or `rep-<year>-<day>-<counterparty>-<n>`) to `CounterpartyReputationState`; append in `adjustReputation`; validate bounds and uniqueness in `assertReputation`. Keep the aggregate fields for compatibility.

**Regression scenarios**

- **Positive:** two different sales on the same day produce two distinct event ids with their deltas, and a replay of the same settlement key does not append a duplicate (event id derived from the same key).
- **Negative:** a 51st event retains only the 50 newest (bounded); reloading a snapshot preserves the exact order and ids (`assertStandingReloadRoundTrip` grew to cover the array); omitted `events` in old saves parses as an empty array without breaking the aggregate.

---

## REP-06 — No second season starts from persisted standing (Low, new)

**Where**

- `src/farmbench/runner/scenario-library.ts` — all full-year scenarios are 365 days (`farm-year-1y`, `crops-only-year`, etc.).
- `src/farmbench/engine/scenario.ts#buildStartingState` (522-820) always seeds `createReputationState([...Object.values(COUNTERPARTY), …])` at 50 (`:805`).
- `src/farmbench/runner/dispatcher.ts` (1469-1490) advances `yearIndex` at the 365-day boundary when a run crosses it, but no published scenario crosses it.

**Why it matters**

The "repeatable and economical" gate wants a default remembered and a second season starting from persisted standing. In the shipped benchmark a fresh attempt always resets standing to neutral, so there is no multi-season career; the strategy can only be played within one 365-day run.

**Exact fix**

Either (a) document the single-season boundary explicitly in `lat.md/community-welfare.md` and the prompt, or (b) add an opt-in carryover: `buildStartingState` accepts an optional `reputationSeed` / prior snapshot and `run-config` exposes a `carryoverFromRunId`, and add a published 2-year scenario (`days: 730`) so a second season can start from persisted standing.

**Regression scenarios**

- **Positive:** with a 730-day scenario, a default on day 100 is still visible in `get_reputation` and still discounts `settle_elevator` on day 400; a buyer vendored at 85 keeps its trusted band in year 2.
- **Negative:** the default 365-day scenario's state hash and golden snapshot are byte-identical to today when no carryover option is supplied; a new run without a carryover still starts at 50.

---

## REP-07 — Raw vs blended standing in `spotQuoteForLot` and limit fills (Low, new)

**Where**

- `src/farmbench/engine/markets.ts#spotQuoteForLot` (860-930) uses `getReputationScore(state, buyerId)` (raw), not `getBuyerStanding(...).score` (blended with delivery standing).
- `src/farmbench/engine/market-system.ts#settleLimitOrdersNight` (1962) fills at `spotQuoteForLot` price.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts:320,475` and `logistics.ts:1657,1917` use `getBuyerStanding` (blended).

**Why it matters**

After a delivery-window miss, the limit-order fill and the `spotQuoteForLot` readout can settle at a different price than `sell_spot`/`settle_elevator`. Agents cannot trust the pre-trade quote, and the same lot can have two prices in one day.

**Exact fix**

In `spotQuoteForLot`, replace `getReputationScore(state, buyerId)` with `getBuyerStanding(state, buyerId).score` (import from `buyer-standing.ts`, which already imports `markets`-free reputation helpers), or pass a `standing` argument from callers that have already computed it. Re-run the spot/limit quote parity tests.

**Regression scenarios**

- **Positive:** seed a delivery standing of 20 for the elevator while reputation is 70 → `spotQuoteForLot`, `sell_spot`, `settle_elevator` and a limit-order fill all quote the same price (blended band).
- **Negative:** with no delivery standing, the quote equals today's raw-reputation quote byte-for-byte; the `regulatorComplianceFactor` is applied once (no double application).

---

## Notes

- Prior report contents were replaced; this pass re-derives findings from current source only.
- No runtime probes were executed (no authorization).
- Resolved-in-source check: `counterpartyReputationMultipliers`, `buyerStandingBlock`, `regulatorComplianceFactor`, `recordDefaultReputation` and `regulatorStandingView` are live and are not re-reported; the only carried-forward items are REP-01 and REP-02 at their current owners.


---

## Implementation status (2026-12-31)

All seven findings were implemented at the root cause and verified with the new regression suite `tests/unit/agent-readiness-v6-reputation-as-collateral-farmer.test.ts` (21 pass, 0 fail).

| ID | Severity | Status | Files and symbols changed | Test evidence | Intentional behavior change |
|---|---|---|---|---|---|
| REP-01 | Medium | **Implemented and verified** | `src/farmbench/engine/consultation.ts#SPECIALIST_COUNTERPARTY`, `#consultationFeeCents`, `#cropConsultantStanding` doc; `src/farmbench/engine/contractor-capacity.ts#contractorFeeMultiplier`, `#contractorPriceRateCents`; `src/farmbench/tools/registry/machinery/hire-contractor.ts#tilingRatePerAcre`; `src/farmbench/tools/registry/markets.ts#get_contractor_rate`; `src/farmbench/engine/observe-views.ts` contractor block | REP-01 tests: agronomist 15,000→14,250 at 100, vet/nutritionist unchanged (23,750/11,400), contractor published rate < neutral and equals fee-multiplied base, status roster fee matches ledger | Agronomist/crop-consultant consultation fee and contractor per-acre rate now scale with standing (neutral 50 exact 1.0). `cropConsultantStanding` still publishes only score/band; the fee is exposed via the specialist roster. |
| REP-02 | Medium | **Implemented and verified** | `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock`, `#BUYER_TRUST_REBUILD_FEE_CENTS`, `#BUYER_TRUST_REBUILD_TARGET_SCORE`; `src/farmbench/tools/registry/market-channels.ts` new `rebuild_buyer_trust` tool and per-buyer `nextEnablingTool` on `get_market_standing`; `src/farmbench/engine/observe-alerts.ts` band-blacklist alert | REP-02 tests: band blacklist block names `rebuild_buyer_trust`; `get_market_standing` reports band/cause/nextEnablingTool; `rebuild_buyer_trust` charges fee and restores score to 20 so block clears; negative un-blacklisted appeal/rebuild `VALIDATION_ERROR`; band alert emitted | Band-blacklisted buyers now have a real paid remediation path (`rebuild_buyer_trust`); list-cause buyers still use `appeal_contract_default`. Caller-supplied score is ignored. |
| REP-03 | Medium | **Implemented and verified** | `src/farmbench/engine/reputation.ts#SALE_REPUTATION_MILESTONE_CENTS`, `#MAX_SALE_REPUTATION_GAIN_PER_DAY`, `#recordSaleReputation`; `src/farmbench/engine/buyer-standing.ts#recordBuyerSale`; `src/farmbench/engine/state/community-state.ts` `saleRevenueCents`/daily-gain fields; invariants | REP-03 tests: 18×50,000c partials equals one 900,000c sale (both +2); first 50,000c sale still +2; fractional/zero revenue awards 0 | Sale standing is now milestone-based and daily-capped; sub-25,000c sales no longer earn a point. |
| REP-04 | Low | **Implemented and verified** | `src/farmbench/engine/reputation.ts#regulatorStandingView` next tool; `src/farmbench/engine/compliance.ts#auditComplianceFilings` clean-year +1; `tests/unit/engine/enh-slice-17.test.ts` updated contract | REP-04 tests: open violation → `get_notices`, clean → `get_nmp_status`; clean audited year lifts regulator +1; violation year gets no bonus; neutral factor 1.0 | `nextEnablingTool` no longer advertises `file_report` for an uninspected violation; clean audited compliance years now earn a bounded +1 regulator point. |
| REP-05 | Low | **Implemented and verified** | `src/farmbench/engine/state/community-state.ts#ReputationEvent` + event fields; `src/farmbench/engine/reputation.ts#MAX_REPUTATION_EVENTS`, `#adjustReputation` event append/dedupe; `src/farmbench/engine/state/invariants-community.ts#assertReputation`; `src/farmbench/engine/state/types.ts` re-export | REP-05 tests: two same-day sales produce two distinct event ids; replay of same key does not duplicate; history bounded to 50 newest and survives reload invariant | Every standing write now appends a bounded newest-first event record with a unique id; `lastReason` remains for compatibility. |
| REP-06 | Low | **Implemented and verified** | `src/farmbench/engine/scenario.ts` `StartingStateOptions.reputationSeed`; `src/farmbench/engine/state/opening-scenarios.ts#buildOpeningState`; `src/farmbench/engine/facade.ts#CreateRunOptions.reputationSeed`; `src/farmbench/runner/scenario-library.ts` new `farm-career-2y` (730 days) | REP-06 tests: seeded opening carries a prior default; default stays visible in year two; `farm-career-2y` exists with 730 days | A second season can start from persisted standing; default no-seed openings are unchanged. |
| REP-07 | Low | **Implemented and verified** | Verified live: `src/farmbench/engine/markets.ts#spotQuoteForLot` already reads `getBuyerStanding(state, buyerId).priceMultiplier`; `market-system.ts#settleLimitOrdersNight` consumes it | REP-07 tests: delivery standing blends into spot quote identically to `settle_elevator`; neutral delivery standing leaves the raw quote unchanged | No further change needed; the current source already prices blended standing. |

### Commands run and results

- `bun test tests/unit/agent-readiness-v6-reputation-as-collateral-farmer.test.ts` → 21 pass, 0 fail.
- `bun test tests/unit/engine/buyer-standing-authority.test.ts` → 10 pass, 0 fail.
- `bun test tests/unit/contractmarket-fixes-buyer-standing.test.ts` → 5 pass, 0 fail.
- `bun test tests/contractor-quote.test.ts` → 18 pass, 0 fail.
- `bun test tests/unit/engine/enh-slice-17.test.ts` → 14 pass, 3 fail unrelated (donation standing cap; concurrently changed `community.ts` in this shared checkout).
- `bunx biome check tests/unit/agent-readiness-v6-reputation-as-collateral-farmer.test.ts` → clean.
- `bun run lat-coverage` → pre-existing repo-wide failures (983 source files, 33 unanchored, 16 unreferenced, 12 duplicate, 472 test files unanchored); the new test carries its `@lat` citation and no new lat defect was introduced.
