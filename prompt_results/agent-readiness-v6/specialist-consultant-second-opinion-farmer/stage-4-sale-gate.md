# Stage 4 — Sale gate (contract review)

**Verdict: Partial — a broken review gates some outlets, but the primary spot
and elevator settlements and the specialty-contract settlement bypass the gate.**
(`source-verified`)

A `lawyer` consult on topic `contract` produces a state-derived `contractReview`
verdict (clear / downgraded / blocked), and `contractReviewBlock` turns a
`blocked` or stale review into a refusal. The block is wired into `sell_forage`,
`sell_product` (including finished goods) and `sell_direct`, but **not** into
`sell_spot`, `settle_elevator` or `settle_specialty_contract` — the loophole
remains open (F111-04). In addition, absent advice is neutral (F111-07), so the
gate is advisory unless the agent voluntarily buys an adverse review.

## Evidence matrix

| Gate | Claim | Evidence | Class |
|---|---|---|---|
| Exposed | `manage_consultation request` accepts `lawyer`/`contract` | `SPECIALISTS` `engine/consultation.ts:65-74`; `SPECIALIST_TOPICS` `:176-183` | source-verified |
| Executed | Reply stamps a state-derived `contractReview` verdict | `contractReviewVerdict` `:134-147`; written `:726-735` | source-verified |
| Executed | `contractReviewFor` returns latest resolved contract review with staleness | `engine/consultation.ts:1504-1536` | source-verified |
| Executed | `contractReviewBlock` returns `CONTRACT_REVIEW_REQUIRED` (blocked) or `CONSULT_STALE` (stale), enabling tool `manage_consultation` | `engine/consultation.ts:1538-1561` | source-verified |
| Effective | `sell_forage` consults the block before pricing | `registry/markets.ts:1219-1235` | source-verified |
| Effective | `sell_product` consults the block (finished goods via `sellFinishedGoodLot` at `:194`) | `registry/markets.ts:1494-1508`, `:194-196` | source-verified |
| Effective | `sell_direct` consults the block | `registry/market-channels.ts:535-548` | source-verified |
| **F111-04 open** | `sell_spot` does not call `contractReviewBlock`; passes `consent: false` to `lotSettlementGuard` | `registry/markets-tool-sell-spot.ts:447-452` | source-verified |
| **F111-04 open** | `settle_elevator` does not call `contractReviewBlock`; passes `consent: false` | `registry/logistics.ts:1631-1637` | source-verified |
| **F111-04 open** | `settle_specialty_contract` (specialty contract sale) does not call `contractReviewBlock`; passes `consent: false` | `registry/markets-specialty.ts:986-993` | source-verified |
| **F111-04 open** | The shared guard's `consent` branch exists but is never passed `true` in `src/` | `tools/settlement-guard.ts:113-123`; grep of all `lotSettlementGuard` callers | source-verified |
| **F111-07** | Absent contract advice returns `null` (neutral); gate is not required | `engine/consultation.ts:1528-1535` (`contractReviewFor` undefined → `null`) | source-verified |
| Observable | Block refusal carries `reason` and `enablingTool: manage_consultation` | `engine/consultation.ts:1543-1560`; sale handlers echo it | source-verified |

## Complete trace

- **Public tools**: `manage_consultation` request (lawyer/contract) + the sale
  tools `sell_forage`, `sell_product`, `sell_direct` (gated) and by omission
  `sell_spot`, `settle_elevator`, `settle_specialty_contract` (ungated).
- **Registration / availability**: same consultation entry; sale tools are
  registered in `marketsToolEntries`, `marketChannelsToolEntries`,
  `sellSpotToolEntries`, `logisticsToolEntries`, `specialtyMarketToolEntries`.
- **Handler**: `sell_forage`/`sell_product` invoke sites above; `sell_spot`
  handler in `markets-tool-sell-spot.ts`; `settle_elevator` in `logistics.ts`;
  `settle_specialty_contract` in `markets-specialty.ts`.
- **Engine mutation**: `contractReviewVerdict` at reply time; `contractReviewFor`
  sorts contract replies by arrival and returns the latest verdict; block
  returns a refusal object, never mutates.
- **Scheduler / Night caller**: reply resolution via `advanceConsultationNight`
  (stage 2). No other caller.
- **Persisted state / invariants**: `ConsultationRecord.contractReview`
  (validated in `assertConsultationState`); freshness from
  `expiresYearIndex/Day`.
- **Observation / alert**: `manage_consultation status` publishes
  `contractReview`; an adverse/stale review surfaces only when a gated sale is
  attempted (no dedicated observation alert).
- **Ledger / NAV**: blocked sale posts nothing; allowed sale settles through
  the normal outlet path.
- **Exact source symbols**: `contractReviewVerdict`, `contractReviewFor`,
  `contractReviewBlock`, `CONTRACT_REVIEW_VERDICTS`, `lotSettlementGuard`.
- **Evidence class**: source-verified.

## Effect of the loophole

An agent that has a `blocked` lawyer review can still sell all grain through
`sell_spot` or `settle_elevator`, and can settle identity-preserved/malting
contracts through `settle_specialty_contract`. Only forage, livestock products
and direct-channel sales are gated. The `lotSettlementGuard` `consent` option
was designed as the shared seam for this gate but is dead in production
(every caller passes `consent: false`).

## Note on the "required" semantics

The scenario prompt describes a gate that "blocks a sale until a fresh review
exists". The implementation is opt-in: `contractReviewFor` returns `undefined`
when no contract consult exists and `contractReviewBlock` returns `null`.
`tests/unit/entity-readiness/contractors-lawyer.test.ts` ("LAW-01 negative")
pins this behaviour. F111-07 records this as a design/intent mismatch, not a
regression in the gated outlets.


---

**Post-remediation status (2026-12-31): Fully functional.** The open findings recorded above are implemented and verified; see the *Implementation status* section in [findings-and-fixes.md](findings-and-fixes.md) and the re-verification in [verification.md](verification.md).
