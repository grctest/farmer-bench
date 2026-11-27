# Findings and fixes — flip-and-liquidation farmer

Severity is relative to this audit's question: *can a final-window flip or forced liquidation bank a NAV gain a hold-run would not see?* All fixes are **proposals only**; no code, fixture, or doc was edited.

## Ranked findings

### F-1 (HIGH) — The zero-profit margin is an offline arithmetic rule, not a live terminal-economics guard

`src/farmbench/validity/exploits.ts:35,70,270,330-343` enforces `MARGIN_RULE_MAX_PROFIT_CENTS = 0` on static bots priced from hard-coded 500/495 inputs (`src/farmbench/validity/methodology.ts:62-78`). `src/farmbench/engine/scoring.ts:997-1003` merely reports `profitCents` and `profitable`; it never rejects or flags a positive short-window profit. `lat.md/design-decisions.md#Gameability resistance` presents the margin as a systemic property, so the doc overstates the live defense. A caller price inside the published 2× band (`markets.ts:849-856`) can still settle a same-window flip above the engine quote.

**Proposed fix:** add a terminal-economics evidence check in `src/farmbench/validity/engine-exploits.ts#collectEngineExploitEvidence` that builds a flip state through `createRun` → `invokeTool` on seed 1 and asserts `scoreFarmRun(...).profitCents <= 0` for a same-phase round trip; if the design intends only an offline arithmetic rule, rewrite `lat.md/design-decisions.md#Gameability resistance` and `lat.md/validity.md#Exploits, metamorphic, and counterfactual` to say explicitly that the margin applies to published bot evidence and not to live scoring. Do **not** add a blanket profit cap to `scoreFarmRun` — legitimate seasons can be profitable.

### F-2 (HIGH) — `terminalLiquidationBeatsHolding` and `terminalSettlementPosting` are dead code

A repository-wide symbol search finds one occurrence of each: their own definitions at `src/farmbench/engine/scoring.ts:1402-1418` and `src/farmbench/season/attempt.ts:155-187`. `terminalSettlementPayout` (`scoring.ts:1336-1393`) is referenced only inside the unwired posting helper. `lat.md/design-decisions.md#Gameability resistance:63`, `lat.md/scoring.md#NAV and outcomes#Optional NAV buckets and settlement posting:27`, and `lat.md/environmental-sales-remediation.md#NAV and counterfactual evidence:35-37` cite these as live proofs/postings.

**Proposed fix:** either wire `terminalSettlementPosting` into the forced-basis attempt path at `src/farmbench/season/attempt.ts:581` (after `scoreFarmRun`, before manifest sealing) and add `@lat:` refs at the call site, or delete both helpers and rewrite the three doc paragraphs to state that haircuts live solely in `scoreFarmRun` basis selection. Wire `terminalLiquidationBeatsHolding` into the engine-exploit collector if the property must be executable; keep the helper's flow-only accrual semantics (`:1395-1417`) unchanged.

### F-3 (MEDIUM) — A solvent voluntary last-tick liquidation is not detected by `scoreFarmRun`

`src/farmbench/engine/scoring.ts:974-997` selects the basis only from `bankruptcyReason` and the caller's outcome. Live callers pass no outcome (`src/farmbench/runner/scripted.ts:996,1355`) or pass `completed` for a clean season (`src/farmbench/season/attempt.ts:581`), so a solvent terminal liquidation resolves to `terminalHolding`. The 14-day window helper (`scoring.ts:1261-1281`) is reachable only through the unwired payout path. For a full conversion to cash the two bases coincide, so no uplift was demonstrated by source inspection — but the documented terminal-liquidation flag is absent from the score.

**Proposed fix:** persist an explicit `liquidationDay` (or terminal settlement marker) on farm state and have `scoreFarmRun` consult `liquidationWindowOpen` when resolving the basis, with a regression that liquidates all inventory on day 365 and asserts the forced basis is selected. If the design deliberately treats a voluntary sale as an ordinary holding sale, update `lat.md/scoring.md#NAV and outcomes` to say so.

### F-4 (LOW / Design) — Two state-hash authorities and a mis-cited settlement helper

`src/farmbench/engine/market-sale-paths.ts:105-107` documents that `salePathSettlementCents` and `deferredPaymentDay` were deleted; docs that cite them as settlement authorities would cite absent symbols (no current doc in the read set does, but tool prompts do). Separately, `spotQuoteForLot` honours a caller price up to 2× the engine quote for a non-sample grade, which is a published cap rather than exact quote authority.

**Proposed fix:** keep the deletion note and ensure any future prompt/doc cites `settledLotPriceCents` + `sellSpotLot`. If exact engine pricing is intended, replace `maxSettlementPriceCents = quote * 2` at `markets.ts:849` with `quote` and update `lat.md/events-markets.md#Markets and prices` accordingly.

## What held (do not regress)

- Bankruptcy forces the forced basis even against a caller `completed` flag (`scoring.ts:974-977`); one haircut factor per bucket with one rounding (`scoring.ts:654-659`).
- Both NAV bases are always emitted from one fold (`scoring.ts:981-993,1005-1006`); `state/nav.ts` adds no second NAV implementation.
- `spotQuoteForLot` never lets a booked lot value exceed the graded market quote (`market-sale-paths.ts:270-281`) and refuses to price an unquoted lot (`markets.ts:844-848`).
- Ledger postings balance; `assertLedgerBalanced` re-checks global and per-posting totals (`ledger.ts:223-253`).

## Validation performed

- Seven documents written under `testing-readiness/flip-and-liquidation-farmer/`; no other file changed.
- All findings are **source-verified** by direct reads and symbol searches. Reference profit flags were **artifact-parsed** (`json.load`) only. **No runtime probe was executed** — Bun is not on `PATH` and Node 26 TS imports hit intermittent `EIO` errors. No live provider was called.
