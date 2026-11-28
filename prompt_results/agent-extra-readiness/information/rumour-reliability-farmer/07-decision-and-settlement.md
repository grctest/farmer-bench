# Stage 7 — Decision and settlement

Rumours themselves never mutate state; knowledge flags change the advice read, which can move a later sale decision within a capped band. **Partial.** [source-verified]

- `RumourItem.stateChange` is always `false` (`src/farmbench/engine/info-network.ts:197,230`); the module header states rumours/advice are observations that change no engine state (`:4-7`). Acting on a rumour requires an ordinary tool call, so no rumour-specific settlement exists.
- Flag→decision: tightened advice noise changes `AdviceRead.value` (`info-advice.ts:465-511`); a delivered market signal can move a `sell_spot` quote only inside `ADVICE_SALE_PRICE_CAP_BPS` (`info-advice.ts:239`, `registry/markets-tool-sell-spot.ts:129-145`).
- No work order is created from a rumour or flag directly; the effect is mediated through the agent's own tool choice.
- Verdict: decision effect is real but indirect and advice-only.
