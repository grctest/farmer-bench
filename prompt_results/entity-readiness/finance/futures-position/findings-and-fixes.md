# Findings and fixes — futures position

## F-04 — High — published maintenance margin is 4% but the code enforces 6%

`src/farmbench/tools/registry/markets.ts#buy_futures` description (`:800`) says "4% maintenance with forced Night liquidation", and `src/farmbench/engine/market-system.ts#enforceFuturesMaintenance` comment (`:957`) says "below 4% of notional". The live constant is `FUTURES_MAINTENANCE_MARGIN_RATE = 0.06` (`src/farmbench/engine/markets.ts:82`) and the code uses it at `:976`. An agent sizing a hedge from the published 4% will under-estimate liquidation risk — materially misleading.
**Fix:** change the description and comment to 6% (or change the constant to 0.04 and update `get_futures_positions#maintenanceFloorCents` consumers) in `src/farmbench/tools/registry/markets.ts`, `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/markets.ts`.
**Positive:** published rate equals enforced floor; a position with 5% equity liquidates only if the published rate is also 6%. **Negative:** a position exactly at the published floor must not be liquidated.

## F-01 — High — provider schema omits `side` and `positionId`

`input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` has 0 hits for `side`/`positionId`; `tools/registry.ts#fallbackInputSchema` closes generated schemas. `buy_futures` reads `side` (`markets.ts:846`) and `close_position` reads `positionId` (`markets.ts:941`), so a schema-conformant native provider cannot open a short or name the position to close.
**Fix:** add `side`, `positionId` to `COMMON_TOOL_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts`, or hand-write schemas in `src/farmbench/tools/registry/markets.ts`.
**Positive:** exported schema contains both keys; a short position closes by id. **Negative:** caller-supplied entry price remains impossible (engine term structure only).

## F-11 — Low — cited underscore constant names are absent

Prompt cites `_MAINTENANCE_MARGIN_RATE`, `_CARRY_BPS_PER_DAY`, `_CONVERGENCE_DAYS`; grep returns 0 hits each. The real exported names are `FUTURES_MAINTENANCE_MARGIN_RATE`, `FUTURES_CARRY_BPS_PER_DAY`, `FUTURES_CONVERGENCE_DAYS` (`markets.ts:82,85,88`) with the cited values 0.06/0.6/120.
**Fix:** correct the citations (do not modify the prompt); if a compatibility alias is desired, re-export the underscore names from `src/farmbench/engine/markets.ts` with a live consumer.
**Positive:** each cited name resolves to one exported constant. **Negative:** no duplicate constant with a divergent value.

## F-09 — Medium — futures expiry not a named deadline

`src/farmbench/engine/observe-alerts.ts#namedDeadlines:378` has no futures branch. `get_futures_positions` discloses `expiryDay`/`expiryYearIndex` and `enablingTool: 'close_position'`, but the deadline list does not.
**Fix:** push a `futures_expiry` deadline per open position with `enablingTool: 'close_position'`, and a `futures_maintenance` alert when equity approaches the floor.
**Positive:** an observation before expiry lists the date with an enabling tool. **Negative:** closed positions produce no deadline.

## F-13 — Medium (low relevance) — standing does not change margin terms

`src/farmbench/engine/markets.ts`/`market-system.ts` import no reputation symbol; margin rates are published constants. No futures-specific wiring is proposed.
**Positive (if wired):** lower standing would widen margin. **Negative:** no caller can alter margin today.

## Non-findings (verified)

- `futuresSettlementEntries` pays `max(0, margin+P&L)` and books loss past margin to `accounts_payable` with live callers in both close and forced liquidation.
- `FUTURES_INITIAL_MARGIN_RATE = 0.08` is the only margin used at open; no caller price reaches `entryPriceCents`.
- No duplicate registrations for `buy_futures`/`close_position`/`get_futures_positions`.
- No cash mint on adverse P&L; posting is always balanced.
