# 12 — Profit and repeatability

**Stage result: Not economically viable** (source-verified; no runtime probe).

The 30,000¢ fee buys no positive economic outcome. There is no payment, discount, buyer term, lien release or reputation gain that a clear review unlocks. Worse, the gate is *recursive*: absent a contract consultation, `contractReviewBlock` is `null` and every sale passes; after a consultation resolves, a `blocked` result or the 90-day stale transition **refuses** the gated sale tools until the farmer pays again. The only rational policy is to never hire the lawyer, so the provider is strictly dominated. Re-engagement is technically repeatable (the caps reset each year, a new brief produces a fresh 6-day lag), but a second engagement repeats the same negative economics.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| Fee | 30,000¢ once per request; no rebate | source-verified | `src/farmbench/engine/consultation.ts:75`, `:559` |
| Positive value of a clear review | none — `clear` returns `null` from `contractReviewBlock`; no payout/premium/term change | source-verified | `src/farmbench/engine/consultation.ts:1538` |
| Gate absent before hiring | `contractReviewFor` returns `undefined` when no resolved contract consult exists | source-verified | `src/farmbench/engine/consultation.ts:1504` |
| Gate appears after hiring | a resolved review becomes the latest; a `blocked` verdict refuses gated outlets; after 90 days every review is stale and refuses with `CONSULT_STALE` | source-verified | `src/farmbench/engine/consultation.ts:1504`, `:1545` |
| Full-brief block probability | zero for the lawyer (min confidence 0.71); the likely result is `clear` (80%) or `downgraded` (20%, inert) | source-verified | `src/farmbench/engine/consultation.ts:659`, `:134` |
| Short-brief block probability | material: quality 0.66 → confidence 0.424–0.624 → most draws < 0.60 | source-verified | `src/farmbench/engine/consultation.ts:530`, `:659` |
| Avoidability | the block is bypassable via `sell_spot`, `settle_elevator`, `donate`, `deliver_to_coop`, `send_to_processing` and other ungated outlets (LAW-06); the gated paths are `sell_product`, `sell_forage`, `sell_direct` | source-verified | `src/farmbench/engine/consultation.ts:1538`; call sites listed in [02](02-what-it-does-vs-records.md) |
| Repeatability | a new request on a later day with a different brief books again; `MAX_CONSULTS_PER_SPECIALIST` resets each year | source-verified | `src/farmbench/engine/consultation.ts:103`, `:109` |
| Re-engagement gap | a fresh 6-day lag always applies; rebooking before the old review expires can get blocked if it lands `blocked`, and cancelling the rebook leaves the old stale review in force | source-verified | `src/farmbench/engine/consultation.ts:455`, `:1504`, `:1710` |
| Value from a keeper contract | none — `sign_marketing_contract` is not gated and does not reward a contract review | source-verified | `src/farmbench/tools/registry/markets.ts:862` |
| Reference profitability | not consulted; no single seed or reference assumption is taken to prove viability | historical (not used) | — |

## Worked source arithmetic (fixed-scenario illustration)

With the recorded scenario (`seed contractors-lawyer-14`, `rulesetId realism_v1`, `farm-year-1y`, 365 days):

- One lawyer engagement: **−30,000¢** cash and NAV.
- Additional expected liability: a full-brief review stays clear for 90 days, then turns `CONSULT_STALE` and refuses `sell_product`, `sell_forage` and `sell_direct` until rebooked. That is **at minimum another 30,000¢** to clear, or permanently worse terms/loss of the direct channel if not rebooked. The ungated spot path is the only escape.
- Upside: **0¢** (no term, price or standing improvement is implemented).
- Therefore the best policy is not to book; the provider cannot show profitability in any seed because no seed produces an upside.

No fixed-seed 365-day run was executed; this conclusion follows from source arithmetic (not a runtime success claim).

## Verdict

Technically repeatable, economically dominated. **Not economically viable.**
