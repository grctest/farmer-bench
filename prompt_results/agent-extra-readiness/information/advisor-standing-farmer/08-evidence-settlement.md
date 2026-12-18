# Stage 8 — Evidence and settlement

**Question:** does the standing band change cash or state through advice, or is it display-only?

**Verdict: DISPLAY-ONLY — no counterfactual cash/state change is committed by a band change through advice.**

## Documented intent

- `lat.md/engine-support.md:23–25`: both advisory helpers "write no state or post a settlement"; evidence rows (`recordExploitEvidence`) are append-only records and touch no NAV, score or cash.
- Lens: a live trust signal should settle a price, fee, term or work order.

## Source reality (source-verified)

- Free `get_advice` (`src/farmbench/tools/registry/info-advice.ts:389–435`) returns `state` unchanged — no ledger entry, no cash/NAV mutation. `standing` and `appliedWeighting` are pure read fields.
- Paid `get_advice` does mutate state, but only through a **standing-independent** chain: `visitCostCents = advisedVisitCostCents(source.id, source.costCents, subscriptions, current)` (446–451), ledger post to `professional_fees`/`cash` (628–647), owner-hour charge (682–693), and `pendingAdviceRequests`/`adviceReads` append (711–723). None of these reads `STANDING_WEIGHT`, `standingRating`, `standing` or `appliedWeighting`.
- `standingRating`/`advisorAdvice` themselves are pure (`advisories.ts:38–51, 66–113`); no `postLedgerEntry`, no `adjustReputation`, no work-order call.
- `get_standing` (`observe.ts:1422–1440`) returns state unchanged; `reputationReport`/`communityReport` are read-only.
- No engine system consumes the band for settlement: `STANDING_WEIGHT` has no caller beyond `advisorAdvice`; `appliedWeighting` terminates in the UI (`journal-panel.tsx:501`) and a UI fixture.
- Delivered advice settlement (`market-advice.ts#...`) can move a `sell_spot` quote through `capBps` (published `ADVICE_SALE_PRICE_CAP_BPS`), but `capBps` is sourced from `ADVICE_SALE_PRICE_CAP_BPS`/signal fields (`info-advice.ts:334–337,747`; `market-advice.ts:409`), never from the standing weight.

## Live-caller chain (including callers)

- `get_advice.invoke` (`info-advice.ts:239`) → `advisorAdvice` (384) → `appliedWeighting` (399/735). Terminal consumers: `journal-panel.tsx#StandingChip` (501), `journal-panel.test.ts:36`. **No settlement chain.**
- `get_standing.invoke` (`observe.ts:1417`) → `standingRating` (1423) → payload; state passed through unchanged.
- Contrast live settlement chain: sale → `market-sale-paths.ts:631` → `reputationPriceMultiplier` → cash. **Standing is absent from this chain.**

## What works / what is broken

- Works: paid advice correctly charges cash/time and stages a signal; reputation-driven sales settle live.
- Broken: a band change never changes cash, NAV, credit terms, fee, work order or state through advice. The lens's "live signal" requirement fails at settlement.

## How to fix

Route the applied weight into a settlement term: e.g. multiply the staged advice's `capBps` by `1/standingWeight` (worse standing → tighter usable price band) in `info-advice.ts#get_advice.invoke`/`market-advice.ts#...`, or feed the band into `buyer-standing.ts` terms as in stage 6, and publish the committed delta in both `get_advice` and `get_field_status`. If it must remain informational, state that explicitly in `lat.md/engine-support.md#Advisories and evidence` and remove "weighting" wording from the tool surface.

See [F1](../findings-and-fixes.md#f1--high-standing-weight-never-changes-advice-a-decision-or-a-settlement) and [F4](../findings-and-fixes.md#f4--low-standing-band-disconnected-from-the-live-reputationterms-system).
