# Findings and fixes

Re-derived on 2026-12-29 from the current tree plus a fixed-seed `--seed 1` dispatcher probe
(`run/probe-default-appeal.ts`, output `run/probe-default-appeal.output.txt`).
Every finding cites a file/symbol with its live-caller chain or a probe observation.

## Severity summary

| ID | Severity | One-line defect |
|---|---|---|
| F-01 | Critical | No live writer of `buyer_default:<contractId>`; the whole default/appeal mechanic is unreachable |
| F-02 | High | `BUYER_BLACKLISTED` is an unregistered result code → `HARNESS_ERROR` when signing as a blacklisted buyer |
| F-03 | High | Observation `contracts` slice (defaultMarkers / blacklistedBuyers / appealEvidenceReady) is pruned by the 900-char budget |
| F-04 | High | `appeal_contract_default` outcome is a day-seeded 50/50 coin flip, not an evidence decision |
| F-05 | Medium | `recordDefaultReputation` writes the raw buyer id; `getBuyerStanding` reads the aliased `elevator` key |
| F-06 | Medium | A granted appeal over-restores reputation (+30 vs the −25 default hit) |
| F-07 | Medium | `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` has no cash effect; `settleDueCollections` has no live input (recovery = 0) |
| F-08 | Medium | A band-blacklisted buyer (score < 15) has no appeal path |
| F-09 | Medium | Unrelated `safety_inspection_done` / force-majeure evidence satisfies the appeal gate for any buyer |
| F-10 | Low | `signForwardContract` checks the blacklist list, not `buyerDefaultKey`; the two authorities can drift |
| F-11 | Low | `get_market_standing` omits buyer score/band and default contract ids |

---

## F-01 (Critical) — the buyer-default marker has no live writer

- **Evidence:** `src/farmbench/engine/marketing-contracts.ts#buyerDefaultKey` (line 150) is referenced only at `marketing-contracts.ts:345` (`clearBuyerDefaultMarkers`), `marketing-contracts.ts:1020` (`settleDueForwardContracts` read), and in comments/observation slicing. `rg "buyer_default" src/farmbench` finds no `programsState.applications` writer. `lat.md/marketing-channels.md` states it: "no current public workflow writes that marker, so buyer nonpayment is not yet a reachable end-to-end event." All unit tests inject the marker directly (e.g. `tests/unit/engine/markets-lien-buyer-default.test.ts:547`, `tests/unit/engine/p0-contracts-integrity.test.ts:56`).
- **Live caller chain:** `settleDueForwardContracts` (`marketing-contracts.ts:1019-1025`) reads the marker every phase via `createMarketSystem` (`src/farmbench/engine/market-system.ts:569`) ← `src/farmbench/engine/systems.ts:278`.
- **Probe:** `B4` payment day without marker → `cashDelta: 46000` of `46000`, `marketSalePaths: null`; `C1` 365-day walk → `defaultsMax: 0`, `markersEver: 0`, `blacklistEver: 0`. `D1` requires an injected marker to reach the 23,000c haircut.
- **Fix:** add a real non-payment event inside `settleDueForwardContracts` before the `buyerDefaults` read: for a due `deferred_pay` payment, derive a payment outcome from persisted buyer standing (e.g. a seeded `uniform(seed,'events',...)` draw keyed to `(contract.id, buyer)` and `getBuyerStanding(state, contract.buyer).score`) and, on failure, write `buyerDefaultKey(contract.id)` into `programsState.applications` so the existing haircut/blacklist/standing cascade runs. Do not accept a caller boolean. Add a dispatcher-level regression test that signs, delivers, advances to payment and observes the haircut without crafting state.

## F-02 (High) — `BUYER_BLACKLISTED` is an unregistered tool result code

- **Evidence:** `src/farmbench/engine/marketing-contracts.ts#signForwardContract` returns `{ code: 'BUYER_BLACKLISTED' }` at line 531. `src/farmbench/tools/tool-codes.ts` registers `BUYER_SUSPENDED` (line 503) but not `BUYER_BLACKLISTED`. `src/farmbench/runner/dispatcher.ts:1615-1627` rejects any unknown code as `HARNESS_ERROR` (`harness: true`).
- **Probe:** `E1` sign while blacklisted → `code: "HARNESS_ERROR"`, message `"tool sign_marketing_contract returned unregistered result code BUYER_BLACKLISTED"`.
- **Why the suite missed it:** `tests/unit/engine/markets-certification-contracts.test.ts:383` calls `signForwardContract` directly (engine level), not `invokeTool`.
- **Fix:** add `'BUYER_BLACKLISTED'` to `TOOL_RESULT_CODES` in `src/farmbench/tools/tool-codes.ts`, or change `signForwardContract` to return `BUYER_SUSPENDED` (already registered and used by `buyerStandingBlock`) and update the unit test. Add a dispatcher-level test asserting a non-harness refusal.

## F-03 (High) — the default surface is pruned out of the observation

- **Evidence:** `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (line 2808) computes `defaultMarkers` from `programsState.applications`, `appealEvidenceReady`, and emits `slices.contracts` at line 2823. `src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_PRUNE_ORDER` (line 118) lists `'contracts'` third, and `boundSalesSlices` (line 164) deletes it once the 900-char `SALES_SLICE_CHAR_BUDGET` is exceeded. `SALES_SLICE_FLOOR` (line 141) does not include it.
- **Probe:** `A2` observation keys at opening: `[saleableLots, gradeDiscountLadder, assetSales, elevator]`; `I1` observation keys with an injected defaulted buyer: `[saleableLots, gradeDiscountLadder, programHints, assetSales, elevator]` — `contracts` absent; `I2` unbudgeted object does carry `defaultMarkers: ["FWD-0-1-0001"]`, `blacklistedBuyers: ["spot_elevator"]`, `appealEvidenceReady: true`.
- **Fix:** in `boundSalesSlices`, treat `contracts` as a floor when it carries a default (`slices.contracts?.defaultMarkers?.length || slices.contracts?.blacklistedBuyers?.length`), or move `'contracts'` ahead of `'buyerTerms'`/`'marketing'` in `SALES_SLICE_PRUNE_ORDER`; additionally expose `defaultMarkers` and `appealEvidenceReady` from `get_market_standing` (see F-11).

## F-04 (High) — the appeal outcome is a seeded coin flip

- **Evidence:** `src/farmbench/tools/registry/market-channels.ts#appeal_contract_default` computes `const draw = uniform(seed, 'events', state.clock.day, rngPhaseCoordinate(state.clock.yearIndex, state.clock.phase, 'contract_appeal', buyer), 0)` and `const granted = draw < 0.5` (lines 370-387). `appealEvidenceSatisfied` gates only admissibility.
- **Probe:** `F2` same buyer, same marker, same evidence string: day 21 → `granted: true`, `reviewDraw: 0.2278`; day 22 → `granted: false`, `reviewDraw: 0.6573`; both `feeCents: 25000`.
- **Fix:** make the outcome deterministic from the evidence class (matching `buyer_default:<contractId>` marker + matching contract ⇒ grant; weaker/global evidence ⇒ deny or partial), or if randomness is intended, key it to `contract.id` (not day/phase) so the agent cannot re-roll it by waiting, and publish the acceptance probability in the tool description.

## F-05 (Medium) — default reputation lands on a key the standing reader ignores

- **Evidence:** `settleDueForwardContracts` line 1179 calls `recordDefaultReputation(next, contract.buyer, haircutCents)` with the raw id; `reputation.ts#recordDefaultReputation` (line 262) → `adjustReputation(state, counterpartyId, ...)` writes `reputation.counterparties[contract.buyer]`. `getBuyerStanding` (`buyer-standing.ts:140`) resolves `standingKeyForBuyer(state, 'spot_elevator')` → `'elevator'` and reads only that key (`reputation.ts:180`).
- **Probe:** `D1` default writes a `spot_elevator` reputation record of 25; `getBuyerStanding(...).reputationScore` is still 51 (the `elevator` record). `J1` isolates it: a `spot_elevator` record at 25 with no delivery standing reads back as `reputationScore: 50`.
- **Fix:** call `recordDefaultReputation(next, standingKeyForBuyer(next, contract.buyer), haircutCents)` (and the same key in `restoreDefaultReputation` / `clearReputationViolations`) so the write and read agree.

## F-06 (Medium) — a granted appeal over-restores reputation

- **Evidence:** `recordDefaultReputation` subtracts 25 (30 when the loss exceeds 100,000c); `restoreDefaultReputation` (line 224) adds `APPEAL_REPUTATION_RESTORATION_POINTS = 30` (line 174) and decrements `defaults`.
- **Probe:** `G1`: reputation 50 → (default) 25 → (granted appeal) 55, a net +5 over the pre-default record; delivery standing 70 → 45 → 55.
- **Fix:** record the applied penalty on the counterparty record (e.g. `defaultPenaltyPoints`) and restore exactly that, or clamp to the pre-default score.

## F-07 (Medium) — the collection delay has no cash effect

- **Evidence:** `settleDueForwardContracts` line 1090 computes `recoverableCents = Math.round(haircutCents * BUYER_DEFAULT_COLLECTION_RECOVERY_PCT)`; `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` is `0` (line 171), so `collectionBooking` is `[]` and `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` (line 164) is never used to schedule anything. `settleDueCollections` (line 352) is a full-amount poster with no haircut logic, and `settleDueForwardContracts` early-returns on `state.market?.contracts === undefined` (line 978) so even a manually inserted `collection` row is stranded without a contracts array.
- **Probe:** `D1` `scheduledCollections: []`; the existing `probes/probe-default-appeal-2.ts` shows a manually inserted `collection` row paying when a contracts array exists and being stranded when it does not.
- **Fix:** either calibrate `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT > 0` (adjusting `BUYER_DEFAULT_HAIRCUT_PCT` to keep the total loss at 50%) so the 30-day collection is a live path, or delete the collection branch and document a permanent immediate loss. Move `settleDueCollections` before the `market.contracts === undefined` early-return so scheduled receipts always settle.

## F-08 (Medium) — band-blacklisted buyers cannot appeal

- **Evidence:** `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` (line 210) returns `enablingTool: 'get_market_standing'` when `blacklistCause === 'band'`; `appeal_contract_default` (`market-channels.ts:314-317`) only accepts a buyer on the persisted `blacklistedBuyers` list.
- **Probe:** `H1` buyer with score 10 → `block: { code: 'BUYER_SUSPENDED', enablingTool: 'get_market_standing' }`; `appeal_contract_default` → `VALIDATION_ERROR` `"buyer is not blacklisted"`. `reputationBand` (`reputation.ts:98`) marks score < 15 `blacklisted`.
- **Fix:** accept `getBuyerStanding(state, buyer).blacklisted` as the appeal precondition and let a grant recompute standing; or document the band block as terminal.

## F-09 (Medium) — unrelated safety evidence satisfies the appeal gate for any buyer

- **Evidence:** `appealEvidenceSatisfied` (`marketing-contracts.ts:182-218`) returns true for `applications.some(entry => entry.startsWith('safety_inspection_done:'))`, any `SAFETY_INSPECTION_DONE` notice, or a filed force-majeure record, independent of buyer or contract. `safety_inspection_done:` is writable through the live safety inspection path (`src/farmbench/engine/safety.ts:236`).
- **Fix:** require the buyer's own `buyer_default:<contractId>` marker as the primary corroboration, scoped to a contract for that buyer; downgrade safety/force-majeure evidence to secondary and buyer-scoped.

## F-10 (Low) — the marker is not the offer gate

- **Evidence:** `signForwardContract` checks `extendedSystems.marketSalePaths.blacklistedBuyers` (`marketing-contracts.ts:526-533`); `buyerDefaultKey` is never consulted by the offer gate. The blacklist list and the marker are written together only in the (dead) default branch.
- **Fix:** route the offer gate through `buyerStandingBlock(state, buyer)` (folds reputation, delivery standing and blacklist) and keep the marker purely as settlement corroboration.

## F-11 (Low) — `get_market_standing` omits derived standing and marker ids

- **Evidence:** `src/farmbench/tools/registry/market-channels.ts:475-492` returns `defaults`, `blacklistedBuyers`, `counterpartyStanding` (raw map) and `directSales` — no `getBuyerStanding` derived `score`/`band`/`priceMultiplier`/`termsMultiplier`/`blacklistCause`, and no `defaultMarkers`/`appealEvidenceReady`. The rich `buyerStanding` slice (`observe-views.ts:2608`) is budget-pruned (F-03).
- **Fix:** add per-buyer `getBuyerStanding` snapshots and the `defaultMarkers` / `appealEvidenceReady` fields to the tool payload so the tool named by `buyerStandingBlock` can actually answer.

---

## Suggested regression coverage

- `tests/unit/engine/markets-lien-buyer-default.test.ts` should drive the whole loop through `invokeTool` (sign → deliver → advance to payment → observe default → appeal) with no injected state, once F-01 has a live writer.
- Add a dispatcher assertion for F-02: signing as a blacklisted buyer must return a known code (not `HARNESS_ERROR`) with `enablingTool: appeal_contract_default`.
- Add a budget test for F-03: `boundSalesSlices` must keep `contracts` when `defaultMarkers.length > 0`.
- Add an appeal-determinism test for F-04: identical evidence on two consecutive days must yield the same outcome, or the tool must publish its probability.
- Add an alias test for F-05: `recordDefaultReputation(state, 'spot_elevator', 1000)` must lower `getBuyerStanding(state, 'spot_elevator').reputationScore`.

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Verdict: **blocked** — the default/appeal mechanic is real code, but no live path reaches it, and three of its entry/exit surfaces break (unregistered blacklist code, pruned observation, coin-flip appeal).

---

## Implementation status (2026-12-31)

Re-derived against the current tree after implementation. Every finding is
implemented and verified; nothing is left open. The original 2026-12-29 audit
sections above are kept intact.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-01 | Critical | Implemented and verified (live writer already landed in tree; re-verified) | `src/farmbench/engine/marketing-contracts.ts` — `BUYER_DEFAULT_SOLVENCY_STANDING`, `buyerSolvencyFailed`, `settleDueForwardContracts` (existing writer retained) | New test `tests/unit/engine/contract-default-appeal-regression.test.ts` › "a sub-solvency buyer defaults with no injected marker and takes the haircut" (pass); `v6-coop-hedging-farmer.test.ts` M-03 (pass) |
| F-02 | High | Implemented and verified (`BUYER_BLACKLISTED` already registered in tree; re-verified) | `src/farmbench/tools/tool-codes.ts` — `BUYER_BLACKLISTED`; `src/farmbench/engine/marketing-contracts.ts#signForwardContract` | New test "signing as the blacklisted buyer is refused with a registered code" (pass, code `BUYER_BLACKLISTED`, not `HARNESS_ERROR`) |
| F-03 | High | Implemented and verified (budget raised and `contracts` in `SALES_SLICE_FLOOR`; re-verified) | `src/farmbench/engine/observe-views-slices.ts` — `SALES_SLICE_CHAR_BUDGET` 10,000, `SALES_SLICE_FLOOR` includes `contracts` | New test "the budgeted observation keeps the contracts slice when a default exists" (pass); probe `observationDefaultContractsPruned: false` |
| F-04 | High | Implemented | `src/farmbench/tools/registry/market-channels.ts#appeal_contract_default`: removed day/phase-seeded `uniform` draw; evidence now decides deterministically, `reviewDraw` removed | New test "an admissible appeal is granted deterministically on consecutive days" (pass; day 21 and day 22 both `granted: true`); updated stale assertion in `tests/unit/engine/p0-contracts-integrity.test.ts`; probe `appealGrantedDay: 21` (no denial day) |
| F-05 | Medium | Implemented | `src/farmbench/engine/marketing-contracts.ts`: `settleDueForwardContracts` writes default reputation through `standingKeyForBuyer`; `restoreDefaultReputation` resolves the standing key; `src/farmbench/tools/registry/market-channels.ts#clearReputationViolations` resolves the standing key | New test "default reputation lands on the standing key the reader consults" (pass); probe `defaultStanding.reputationScore` drops to 26 after the default and returns to 51 after the grant |
| F-06 | Medium | Implemented | `src/farmbench/engine/state/community-state.ts` — `CounterpartyReputationState.defaultPenaltyPoints`; `src/farmbench/engine/reputation.ts#recordDefaultReputation` records the hit; `src/farmbench/engine/marketing-contracts.ts#restoreDefaultReputation` restores the recorded hit exactly; `APPEAL_REPUTATION_RESTORATION_POINTS` fallback 25 | New test "a granted appeal restores exactly the recorded default penalty" (pass, pre-default score returned, no over-restore) |
| F-07 | Medium | Implemented | `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` settles due collections before the `market.contracts === undefined` guard and drops the dead `recovery = 0` collection-booking branch (permanent 50% write-off); `src/farmbench/engine/observe-views.ts#buyerTerms` publishes `buyerDefaultHaircutPct`, `buyerDefaultCollectionDelayDays`, `buyerDefaultCollectionRecoveryPct` | New test "scheduled collections settle even without a contracts bucket" (pass, 4,000c posted and row removed); existing haircut/delay tests pass; probe `scheduledCollections: []` + `BUYER_DEFAULT_WRITE_OFF` |
| F-08 | Medium | Implemented | `src/farmbench/tools/registry/market-channels.ts#appeal_contract_default` accepts `getBuyerStanding(state, buyer).blacklisted` (list or score band); granted appeal recomputes standing and lifts the band | New test "a score-band blacklist reaches the appeal gate and a grant lifts it" (pass); probe `bandAppealCode: "APPEAL_DENIED"` (no longer `VALIDATION_ERROR "buyer is not blacklisted"`) |
| F-09 | Medium | Implemented | `src/farmbench/engine/marketing-contracts.ts#appealEvidenceSatisfied` requires the buyer's own `buyer_default:<contractId>` marker on one of that buyer's contracts; safety-inspection / force-majeure fallback removed; observation `appealEvidenceReady` uses the same scoped authority | New test "unrelated safety evidence cannot corroborate a default appeal" (pass, `APPEAL_DENIED`); existing "seller-authored marker cannot corroborate the appeal" passes |
| F-10 | Low | Implemented and verified (offer gate already routes through `buyerStandingBlock`; re-verified) | `src/farmbench/engine/marketing-contracts.ts#signForwardContract` — `buyerStandingBlock` gate | New F-02 test and existing `enh-slice-26b` milk-pass; band-blacklist refusal path verified |
| F-11 | Low | Implemented | `src/farmbench/tools/registry/market-channels.ts#get_market_standing` now returns `defaultMarkers` and `appealEvidenceReady` (per-buyer `buyers` snapshots already present); `src/farmbench/engine/marketing-contracts.ts#buyerDefaultContractIds`, `appealEvidenceReady` | New test "get_market_standing publishes default markers and appeal evidence" (pass) |

### Intentional behavior changes

- `appeal_contract_default` is now a deterministic, evidence-driven grant instead of a day/phase-seeded 50/50 draw; it no longer returns `reviewDraw`.
- The appeal gate only accepts the buyer's own `buyer_default:<contractId>` marker (scoped to that buyer's contracts); unrelated safety-inspection or force-majeure records cannot corroborate another party's default.
- Default reputation is recorded/restored on the canonical standing key (`elevator` for `spot_elevator`/`elevator-staff`), and a granted appeal restores the exact recorded penalty (no over-restore).
- `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` remains `0`: the haircut is a permanent immediate write-off, and the dead collection-booking branch was removed; the published constants are now surfaced in the observation `buyerTerms` slice.

### Notes on unrelated pre-existing failures observed while verifying

- `tests/unit/engine/markets-lien-buyer-default.test.ts`: two "sale friction" tests fail with `DELIVERY_REQUIRED` (delivery-enforcement behavior outside this report).
- `tests/unit/engine/markets-slot-depth.test.ts`: "granted appeal clears buyer-default markers and files notice" times out because its fixture mutates `clock.day` without a coherent tick, tripping the clock invariant (`state clock tick/day/phase dimensions disagree`) on any tool call, not only the appeal.
- `tests/unit/fail-closed-evidence.test.ts`: the granted-appeal and receiving-inspection tests trip `[market] forward contract contract-fc is invalid` from the fixture's invalid status; same failure occurs on a read-only tool.
- `tests/unit/observation-completeness-sales.test.ts`: one herd test throws `RangeError: NAV bucket livestock must be a safe integer` in scoring, independent of the sales changes.
- `tests/unit/engine/p0-contracts-integrity.test.ts`: "a delivery shortfall writes a seller-shortfall marker and payable" expects a payable message although starting cash covers the buyback; shortfall code was not touched.
