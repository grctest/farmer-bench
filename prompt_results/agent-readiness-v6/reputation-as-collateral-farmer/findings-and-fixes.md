# Findings and fixes — reputation-as-collateral farmer

**Verdict: PARTIALLY READY.** Two open findings, both **Medium**, at the exact symbol owners
named in the prompt's current-implementation notes. No Critical or High finding was found in
this narrow strategy. All claims below are **source-verified** in this checkout; no
dispatcher probe and no test command were run, so no dispatcher-path success is asserted.

Severity ranking: Critical > High > Medium > Low. Each finding carries an exact file/symbol
fix and one positive and one negative regression scenario.

---

## REP-01 [Medium] The service-fee discount applies only to the vet

- **Where (current symbol owner):**
  - `src/farmbench/engine/consultation.ts#requestConsultation`, lines 463-474 —
    `feeMultiplier = specialistId === 'vet' ? reputationServiceFeeMultiplier(getReputationScore(state, COUNTERPARTY.vet)) : 1`.
  - `src/farmbench/engine/consultation.ts#advanceConsultationNight`, lines 601-603 and 622 —
    `vetTerms` is applied to reply confidence only for `specialistId === 'vet'`.
  - `src/farmbench/tools/registry/consultation.ts#consultationToolEntries`, lines 250-252 —
    `vetStanding`, `cropConsultantStanding`, `nutritionistStanding` are published in
    `manage_consultation action=status` from `consultation.ts#vetConsultStanding`,
    `#cropConsultantStanding`, `#nutritionistConsultStanding` (1647-1683), each carrying
    `score/band/price/terms`.
  - Secondary instance: `src/farmbench/tools/registry/machinery/hire-contractor.ts:604-613`
    prices the hire from `contractorWeekQuote` (`src/farmbench/engine/contractor-capacity.ts#contractorWeekQuote`,
    323-355) with no standing term, although `hire-contractor.ts:1262-1276` writes
    `COUNTERPARTY.contractor` standing +2 on an honoured job.
- **Why:** `reputationServiceFeeMultiplier` (`reputation.ts#119-121`) is the documented
  service-fee authority (`2 - reputationPriceMultiplier(score)`; neutral 50 → 1.0,
  score 85 → 0.97, score 100 → 0.95), but only the vet's fee is routed through it.
  A strategy that deliberately builds nutritionist/agronomist standing sees the better
  `terms` in status yet pays the full catalog fee in cash — the standing edge is
  advertised but not settled. Contractor standing is written but never prices the hire.
- **Evidence:** **source-verified** (branch at `consultation.ts:465-470`; no other
  `reputationServiceFeeMultiplier` call for those specialists — the full caller set is
  `consultation.ts:467`, `animal-care.ts:1662`, `call-vet.ts:49`, `input-market.ts:690`,
  `market-input-quote.ts:81`). **Not runtime-probed.**
- **Exact fix:**
  1. In `src/farmbench/engine/consultation.ts`, add a closed mapping next to
     `SPECIALIST_TOPICS`:
     `const STANDING_FEE_COUNTERPARTY: Readonly<Partial<Record<SpecialistId, string>>> = { vet: COUNTERPARTY.vet, agronomist: COUNTERPARTY.agronomist, nutritionist: COUNTERPARTY.nutritionist };`
     and replace lines 465-470 with
     `const standingKey = STANDING_FEE_COUNTERPARTY[specialistId];`
     `const feeMultiplier = standingKey === undefined ? 1 : reputationServiceFeeMultiplier(getReputationScore(state, standingKey));`
     Keep `Math.max(1, Math.round(specialist.costCents * feeMultiplier))` and the existing
     `costCents` persisted on `ConsultationRecord`, so old saves stay valid.
  2. In `src/farmbench/engine/consultation.ts#advanceConsultationNight` (line 622), apply
     the same mapped specialist's `reputationTermsMultiplier(getReputationScore(...))` to
     `confidence`, so the published `terms` value actually changes the reply instead of
     being a status-only number.
  3. Optional but consistent: in `src/farmbench/tools/registry/machinery/hire-contractor.ts`
     (line 604), scale `quotedRatePerAcre` by
     `reputationServiceFeeMultiplier(getReputationScore(state, COUNTERPARTY.contractor))`
     before `lockedCostCents`, and disclose the standing basis in the result
     (`ignoredArgs` still reports caller over-market offers).
  4. Do **not** change `DEFAULT_REPUTATION_SCORE` or the multiplier constants: neutral 50
     must stay byte-identical for untouched saves.
- **Positive regression scenario:** fixed seed `rep-collateral-114`, `realism_v1`, canonical
  opening, 365-day horizon. Drive `vet`, `agronomist` and `nutritionist` scores to 100
  through the live writers (repeat bookings + resolved non-verification replies, within
  `MAX_CONSULTS_PER_SPECIALIST=6` per year), then call
  `manage_consultation action=request` for each. Assert returned `costCents === Math.max(1, Math.round(SPECIALISTS[id].costCents * 0.95))`, the `professional_fees` ledger debit equals that number, `finance.cashCents` mirrors `accountBalanceCents`, and `status` `terms` equals the confidence multiplier applied at Night. For the contractor variant, assert the hired cost falls below the seed/capacity quote at contractor score 100.
- **Negative regression scenario:** same seed, untouched opening (all scores 50). Assert
  `costCents === SPECIALISTS[id].costCents` for every specialist (no drift at neutral), and
  a caller-supplied `score`, `band`, `feeMultiplier` or `priceMultiplierCents` argument is
  either rejected by the closed schema or echoed in `ignoredArgs` and has no effect on the
  fee or ledger. Also assert a cancelled consult still refunds exactly the recorded
  `costCents` (`consultation.ts#cancelConsultation`, 1529-1645).

---

## REP-02 [Medium] Score-band blacklist has no remediation path

- **Where (current symbol owner):**
  - `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock`, lines 222-235 — for
    `blacklistCause === 'band'` it returns `enablingTool: 'get_market_standing'`; its own
    comment (215-221) states "A score-band blacklist has no appeal path today".
  - `src/farmbench/tools/registry/market-channels.ts#appeal_contract_default`, lines
    286-307 — refuses unless `(prior.blacklistedBuyers ?? []).includes(buyer)`.
  - `src/farmbench/tools/registry/market-channels.ts#get_market_standing`, lines 442-461 —
    returns only `defaults`, `blacklistedBuyers`, `counterpartyStanding`, `directSales`;
    the generated schema (`src/farmbench/tools/input-schema-fallbacks.json`,
    `get_market_standing`) has no `buyer` key.
  - `src/farmbench/engine/reputation.ts#recordSaleReputation` (252-259) via
    `buyer-standing.ts#recordBuyerSale` (243-253) is the only positive elevator writer,
    and every sale outlet calls `buyerStandingBlock` first (`markets-tool-sell-spot.ts:203`,
    `logistics.ts:1560`, `markets.ts:176/1429`, `community.ts:577`).
- **Why:** `getBuyerStanding` marks a buyer `blacklisted` when either the persisted list
  contains it (`cause: 'list'`) or `reputationBand(score) === 'blacklisted'` (`score < 15`,
  `cause: 'band'`, `reputation.ts#reputationBand:93-100`). A listed buyer can appeal with
  evidence and a 25,000c fee (`restoreDefaultReputation` +30, standing +10,
  `marketing-contracts.ts#restoreDefaultReputation:195-219`). A band-blocked buyer is
  pointed at a read-only tool that cannot show the score, band or cause, and the appeal
  refuses it because it is not on the list. Since the only positive writer is a sale and
  sales are blocked, the score can never climb back above 15 — a permanent lockout.
- **Evidence:** **source-verified** (all four call paths and the sole positive writer
  read in this checkout). **Not runtime-probed.**
- **Exact fix:**
  1. In `src/farmbench/tools/registry/market-channels.ts#appeal_contract_default`, replace
     the membership-only guard (286-295) with a cause-aware guard:
     `const standing = getBuyerStanding(state, buyer);`
     `const appealable = (prior.blacklistedBuyers ?? []).includes(buyer) || standing.blacklistCause === 'band';`
     and refuse only when `!appealable`. Keep `appealEvidenceSatisfied` (296-307) and the
     25,000c fee (308-318) unchanged; `evidenceTool: 'file_force_majeure'` remains the
     disclosed evidence path.
  2. In the granted branch (414-420), ensure the reputation write lands on the canonical
     key even for a band cause: pass `standingKeyForBuyer(state, buyer)` into
     `restoreDefaultReputation`, and, when `record.defaults === 0`, still add a bounded
     remediation credit via `adjustReputation(state, standingKeyForBuyer(state, buyer), APPEAL_REPUTATION_RESTORATION_POINTS, 'contract appeal granted', state.clock)` so the score crosses the `blacklisted` band. Clear the `buyer_default:` markers as today.
  3. In `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` (229-234), return
     `appeal_contract_default` for both causes and update the stale comment (215-221).
  4. In `src/farmbench/tools/registry/market-channels.ts#get_market_standing` (442-461),
     accept an optional `buyer`/`buyerId` and return per-buyer `score`, `band`,
     `priceMultiplier`, `termsMultiplier`, `blacklistCause` from
     `getBuyerStanding(state, standingKeyForBuyer(state, buyer))`, alongside the existing
     aggregate fields. Add the key to `src/farmbench/tools/input-schema-fallbacks.ts` so
     the provider schema exposes it.
  5. In `src/farmbench/engine/observe-alerts.ts:3259-3260`, name `get_reputation` (which
     already shows band/score) or the appeal tool instead of only `get_market_standing`.
     Optionally move `buyerStanding` ahead of `buyerTerms` in
     `src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_PRUNE_ORDER` (51-69) so the
     standing row is not pruned first; this is a presentation fix, not the core remedy.
- **Positive regression scenario:** fixed seed `rep-collateral-114`, `realism_v1`, canonical
  opening, 365-day horizon. Drive the elevator score to 0 with a recorded default
  (`marketing-contracts.ts#recordDefaultReputation` path, state-derived), confirm
  `sell_spot` and `settle_elevator` both return `BUYER_SUSPENDED` with
  `enablingTool: 'appeal_contract_default'`, confirm `get_market_standing buyer=elevator`
  returns `score: 0, band: 'blacklisted', blacklistCause: 'band'`, then file an appeal with
  corroborated evidence and 25,000c cash. Assert score rises above 15, `blacklisted` is
  false, and the next `sell_spot` succeeds and credits elevator standing through
  `recordBuyerSale`.
- **Negative regression scenario:** same seed and blocked score. Assert an appeal with
  no/uncorroborated evidence returns `APPEAL_DENIED`, insufficient cash returns
  `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'`, and both leave the
  blacklist, score, ledger and cash unchanged. Assert a caller-supplied `score`, `band` or
  `blacklisted:false` argument cannot clear the block (closed schema / `ignoredArgs`), and
  `restoreDefaultReputation` still refuses to raise a counterparty whose `defaults <= 0`
  (`marketing-contracts.ts:200-203`). Finally assert untouched saves (score 50, no
  blacklist) still have `buyerStandingBlock(...) === null`.

---

## Resolved since prior audit

No prior report exists in the target folder `prompt_results/agent-readiness-v6/reputation-as-collateral-farmer/`
(created during this audit). The only historical lead is
`prompt_results/agent-sales-readiness-v2/27-buyer-reputation-farmer/` (prior finding IDs
F1–F13), read for IDs and probe hints only — **historical**, used to establish no current
status. Per the prompt note, no claim there was formally removed as resolved; the following
items were instead re-verified live in current source (**source-verified**) and are **not**
re-reported as open:

| Item | Current symbol owner | Current evidence |
|---|---|---|
| `counterpartyReputationMultipliers` is live | `src/farmbench/engine/reputation.ts#counterpartyReputationMultipliers` (180-190) | Callers `buyer-standing.ts:158`, `consultation.ts:1653/1665/1679`; derives from `getReputationScore`, never a caller label. |
| `buyerStandingBlock` is live | `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` (222-235) | Seven live call sites in sell/settle/delivery/negotiation paths (stage 4 matrix). |
| `regulatorComplianceFactor` is live | `src/farmbench/engine/buyer-standing.ts#regulatorComplianceFactor` (115-127) | Applied in `getBuyerStanding` price and terms (`buyer-standing.ts:178, 203-207`); reaches spot (`markets-tool-sell-spot.ts:461`), forward (`marketing-contracts.ts:1159`) and processor (`markets.ts:1832`) settlement. |
| `recordDefaultReputation` is live | `src/farmbench/engine/reputation.ts#recordDefaultReputation` (262-274) | Callers `credit.ts:672` and `marketing-contracts.ts:1037, 1407`; persisted defaults and score. |
| `regulatorStandingView` is published | `src/farmbench/engine/reputation.ts#regulatorStandingView` (492-515) → `observe-views.ts:6055` → `observe.ts:4584-4586` | `Observation.regulatorStanding` with `score/band/filings/openViolations/nextEnablingTool`. |
| `REPUTATION_TRUSTED_MIN_SCORE` added | `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` (90) | Used by `reputationBand` (95); new/relevant symbol per prompt note. |
| Processor standing prices payouts | `src/farmbench/tools/registry/markets.ts:1832` | `welfareAdjustedBaseCents * processorStanding.priceMultiplier` — prior doc-overstatement lead F12 no longer matches source. |

Runtime behavior was **not re-probed**: the optional fixed-seed dispatcher probe was
skipped, and no test command was run. Committed artifacts (docs, schemas, manifests) are
dated evidence only.

## Secondary source-verified observations (historical leads, not re-ranked as open)

These remain visible in current source but are outside the two open items designated by the
prompt. They are recorded here and in `verification.md` for completeness, **not** promoted
to Critical/High/Medium/Low findings:

- `src/farmbench/engine/market-system.ts#counterpartySalePriceCents` (1443) still has no
  non-test caller (prior F4); the live price math is in `getBuyerStanding` /
  `settledLotPriceCents`.
- `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations` (432-526) and
  `#getElevatorMatrix` (789-798) do not call `buyerStandingBlock`, though `settle_elevator`
  does (1560) (prior F6).
- `src/farmbench/tools/registry/market-channels.ts#get_market_standing` (442-461) still
  cannot show the score/band/cause that the band block names as its enabling tool (prior
  F7) — carried into REP-02's fix rather than ranked separately.
- `market-channels.ts:319-333` still computes `reviewDraw` and echoes it while
  `const granted = true` (prior F8); `reputation.ts:537-546` still exports five alias
  names with no in-repo callers (prior F9).
- `marketing-contracts.ts:1037, 1407` pass raw `contract.buyer` to
  `recordDefaultReputation` instead of `standingKeyForBuyer(state, contract.buyer)` (prior
  F3); stage 5 documents this as a key-folding observation.
- `observe-views-slices.ts#SALES_SLICE_PRUNE_ORDER` (51-69) can prune the `buyerStanding`
  row under the 900-char budget (prior F13), though `get_reputation` and
  `get_market_standing` remain unbudgeted read tools.
- `logistics.ts:1788/1811` re-derives elevator price/terms from the blended score using
  `reputationPriceMultiplier`/`reputationTermsMultiplier`, so `regulatorComplianceFactor`
  does not reach the elevator ticket even though it reaches spot/forward/processor
  (prior F10-adjacent). Elevator applies both price and terms multipliers; spot applies
  only price.
- `marketing-contracts.ts:1159` re-multiplies a signed forward delivery price by
  `standing.priceMultiplier` (prior F11).
