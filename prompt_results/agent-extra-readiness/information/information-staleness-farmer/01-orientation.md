# Stage 1 — Orientation

**Question:** do `buildObservation` and the info reads surface dated records, expiry dates and enabling refresh tools?

## What works (source-verified)

- `src/farmbench/engine/observe.ts#buildObservation` publishes retained advice reads through `activeAdviceReads(infoNetwork.adviceReads, current)` (lines 4167–4190). Each row is tagged with `ADVISORY_PROJECTION_BASIS` (`settlementInput: false`), carries `id/sourceId/topic`, an age computed from the 365-day clock, published accuracy/bias as a confidence label, and resolved forecast outcomes.
- The observation's `alerts` array is assembled at `observe.ts` line 4679 from `allAlerts` (which includes imagery alerts via `observe-views.ts` line 5055) plus `domainObservationAlerts(state, options.seed)` (line 4682), which includes the advice expiry stream. Alerts carry `enablingTool`, and `finalizeAlert` resolves it against the live registry (`observe-alerts.ts` lines 4652–4672).
- `get_advice` (`tools/registry/info-advice.ts#infoAdviceToolEntries`, order 54) and `get_imagery_status` (`tools/registry/imagery.ts#imageryToolEntries`, order 157) are phase-`'*'` reads that publish `expiresAt`, `adviceReads`, `alerts`, and (for imagery) `daysToExpiry`, `fresh`, `stale`/`expiringSoon` counts and `enablingTool: 'order_imagery'`.
- `lat.md/tools.md#Observations` and `lat.md/crops.md#Precision imagery and decision support` describe this surface; the implementation matches the contract for the common case.

## What is broken / missing for an AI agent

- **F1 (medium):** `observe-alerts.ts#domainObservationAlerts` shows at most 8 of 16 retained advice-expiry alerts (`.slice(0, 8)`), and only one expired read via `.find()`. The agent can miss the warning entirely.
- **F2 (medium):** an expired advice read yields two different alert ids (`advice:stale:<id>` and `advice:<id>:expiry`) — a documented-contract violation ("single stale alert").
- **F3 (low):** `get_imagery_status` shows `imageryAdvice` for expired orders even though the settlement gate refuses them.
- No runtime probe was run (operator constraint); orientation evidence is static.

## How to fix

Severity-sort and aggregate the advice stream in `domainObservationAlerts`; de-duplicate expired advisories; gate the imagery-status advice projection on `imageryFresh`. Exact symbols in [findings-and-fixes.md](findings-and-fixes.md#F1).
