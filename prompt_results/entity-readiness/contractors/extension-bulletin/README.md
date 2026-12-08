# Extension bulletin (`extension_bulletin`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-26-extension-bulletin.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon. Runtime not re-probed.

## Overall verdict

**Fully functional technically; economic result not established.**
Original verdict -> enhanced verdict: unchanged.

`PUBLISHED_ADVICE_SOURCES` (`src/farmbench/engine/info-network.ts`): `extension_bulletin` = accuracy 0.78, bias 0.02, fee 0c, lag 3 days, 0.25 owner-hours, no conflict (info-network.ts:65-74, source-verified). Matches the prompt: the more accurate but slower free source.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Source identity | Fully functional | `id: 'extension_bulletin'`, `kind: 'extension'` (info-network.ts:65-74); `get_advice` publishes id/kind/accuracy/bias/lag/owner-hours from `PUBLISHED_ADVICE_SOURCES` (info-advice.ts:361-377) through its single registration (info-advice.ts:238) |
| 2 | Zero-fee access | Fully functional | 0c fee means no cash gate; 0.25 h is charged by `chargeAdviceHours` (market-advice.ts:175-199) and read by scheduler capacity (scheduler/capacity.ts:531) |
| 3 | Latency | Fully functional | 3-day lag from `advisedLagDays` (info-subscriptions.ts:190-204); market-topic reads stage a pending signal due at D+3 (info-advice.ts:646-663) resolved by `advanceAdviceNight` (finance-system.ts:197) |
| 4 | Noisy advice | Fully functional | 0.78 accuracy / 0.02 bias (info-network.ts:65-74); `adviceObservation` applies the spread and the 0.15 band floor (info-network.ts:390, 431-470) |
| 5 | Persistence/observation | Fully functional | `recordAdviceRead`, `activeAdviceReads`, `adviceAlerts` (info-state.ts:205, 230-292) |
| 6 | Price authority | Fully functional (corrected) | Not "suggestion only": a delivered `price` signal is decision-usable and moves `sell_spot` inside `ADVICE_SALE_PRICE_CAP_BPS` = 100 bps (market-advice.ts:68, 513-547; markets-tool-sell-spot.ts:679). Non-price topics stay advisory |
| 7 | Profit/invariants | Not established | free and fairly accurate; value depends on decisions |

## Enhancement pass

Source-only re-verification of 8 material claims (the published profile row plus the 7 stage verdicts).
Counts: **7 confirmed / 1 corrected / 0 invalidated / 1 new finding**. The corrected claim is stage 6 (the original "suggestion only" wording overstated the absence of price authority); the new finding is NEW-01 (Low). No runtime probe was performed.

## Findings

No original material finding. The free sources form a deliberate trade-off curve - neighbour coffee (fast, unreliable), extension bulletin (slower, reliable), paid services (cost, accuracy).

### NEW-01 (Low) - Owner-hour gate uses a hard-coded 16 h limit instead of the published 12 h band

- Evidence class: **source-verified**
- File/symbol: `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (info-advice.ts:497-508); `src/farmbench/engine/labor.ts#OWNER_OPERATOR_BANDS` (labor.ts:475-478); `src/farmbench/catalog/data/labour/labour.json:25` (`max_hours_per_day: 12`).
- Why: `get_advice` refuses only when `workedHoursToday + source.ownerHours > 16`, while the owner-hour capacity seam (`src/farmbench/engine/scheduler/capacity.ts:531`) and other owner-hour tools (`manure-storage.ts:45`, `perennial-blocks.ts:50`) read the published 12 h `OWNER_OPERATOR_BANDS.maxHoursPerDay`. Advice can therefore consume hours past the published band before it is refused, and the literal 16 is a second, undocumented authority.
- Fix: replace the literal 16 with `OWNER_OPERATOR_BANDS.maxHoursPerDay` (or a dedicated exported advice-hours authority) and echo `maxHoursPerDay` in the `NO_OPERATOR` payload.
- Positive regression scenario: with 11.5 h already worked, a 0.25 h extension read succeeds; at 11.9 h it returns `NO_OPERATOR` naming the 12 h band and charges nothing.
- Negative regression scenario: no advice read may push `wellbeing.workedHoursToday` past the published band while the scheduler would price overtime; a run with the old 16 h limit still permits the 12.5 h read and fails this scenario.

Method: [verification.md](verification.md).
