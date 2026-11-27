# Stage 7 — Decision and settlement

**Question:** does acting on a rumour or flag change a work order or a settled outcome?

**Source-verified — flags change a bounded settled outcome indirectly; rumours do not.** Rumour items are explicitly `stateChange: false` (`info-network.ts:198`) and the module header says "Nothing here changes engine state" — their only effect is on the agent's beliefs, as designed for a belief-metric benchmark. Attending an event does mutate cash and owner hours through `info-events.ts` and writes a flag.

The flag's live decision effect runs through advice: `adjustedRiskRate` → `fidelityMultiplier` → `adviceObservation` `value`/`errorBand` → a staged `PriceSignal` via `makePendingAdviceRequest` (`market-advice.ts:makePendingAdviceRequest`) → `advanceAdviceNight` delivery → `sell_spot` applies `adviceSalePriceMultiplier` bounded by `ADVICE_SALE_PRICE_CAP_BPS` (`market-advice.ts:438-455`). So a flag can change a settled sale price, but only inside the published cap and only for price-topic advice; it never directly changes a work order.

No caller passes `knowledgeFlags` into the scheduler, `createSprayWorkOrder`, `task-assignments.ts` or the resistance/labour gates. `attendEvent`'s `WRONG_PHASE`/`NO_OPERATOR` branches are the only hard decision effects.

**Verdict:** a real but narrow settlement effect. No new finding beyond stage 6; this is the mechanism by which that finding matters.
