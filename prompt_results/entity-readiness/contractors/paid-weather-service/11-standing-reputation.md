# Stage 11 - Standing and reputation

**Gate:** subscribing either moves a standing/reputation band through a live caller, or the relationship is explicitly standing-neutral; free alternatives must not carry a paid-service reputation bonus.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Purchase result is standing-neutral | `get_advice` buy response publishes `standingEffect: 'none'` and `standing`/`appliedWeighting` from `standingRating`/`advisorAdvice` read-only calls (`src/farmbench/tools/registry/info-advice.ts:379-388`, `:734-735`, `:746`) | source-verified |
| Delivered signal carries no standing effect | `advanceAdviceNight` stamps `standingEffect: 'none'` on every delivered signal (`src/farmbench/engine/market-advice.ts:409-411`); `get_advice` `signalRef` response repeats `standingEffect: 'none'` (`info-advice.ts:339`) | source-verified |
| No reputation mutation in advice/subscribe handlers | No `adjustReputation` or `reputationBand` call in `info-advice.ts`, `info-subscriptions.ts` or the `subscribe` handler; `standingRating` only reads cash/debt/operating line (`info-advice.ts:379-383`) | source-verified |
| `buyer_reputation` is a read | Topic `buyer_reputation` reports an existing band without mutating it; the tool description states buying advice is standing-neutral (`info-advice.ts:273`, `:792-794`) | source-verified |
| Free alternatives carry no bonus | `extension_bulletin`/`neighbour_coffee` have identical `standingEffect: 'none'` handling because it is set unconditionally on the buy/signal responses | source-verified |
| Trusted band authority exists but is not moved by weather | `REPUTATION_TRUSTED_MIN_SCORE = 85` drives `reputationBand` (`src/farmbench/engine/reputation.ts:89-100`); its only direct reference is inside `reputationBand`, and the new contractor counterparty caller uses `getCounterpartyReputation`/`adjustReputation` on contractor work, not advice (`src/farmbench/tools/registry/machinery/hire-contractor.ts:30-34`, `:151`, `:1262`) | source-verified |

## Trace

- **Public tool/action and exact schema:** `get_advice` (`topic=buyer_reputation` read), `get_advice` buy response fields `standing`, `standingBand`, `standingEffect`.
- **Registration/availability predicate:** as stage 1.
- **Handler:** `infoAdviceToolEntries[0].invoke`.
- **Engine mutation:** no reputation/standing field written.
- **Scheduler/Night caller:** none for standing; contractor standing is a separate Night/booking path.
- **Persisted state and invariants:** `assertCommunityState`/`assertSubscriptions` validate standing and subscriptions independently (`lat.md/invariants.md:29-31`, committed-artifact).
- **Observation/alert:** `standingEffect: 'none'` on both purchase and delivered-signal responses.
- **Ledger/NAV settlement:** 2,000¢ affects cash/NAV only, never standing.
- **Exact source symbols:** `standingRating`, `advisorAdvice`, `reputationBand`, `REPUTATION_TRUSTED_MIN_SCORE`, `adjustReputation`, `standingEffect: 'none'`.
- **Evidence class:** source-verified.

## Assessment

**Pass (explicitly standing-neutral).** Buying weather advice, including the paid source and its 18,000¢ subscription, does not move any buyer or counterparty standing band, and the free alternatives do not silently acquire a paid-service bonus. This is the documented intended relationship, not a missing caller.
