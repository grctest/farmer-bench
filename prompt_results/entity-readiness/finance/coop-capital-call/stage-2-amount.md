# Stage 2 - Amount

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Sizing

`coopCapitalCallTerms` reads `extendedSystems.coop.equityCents` (rounded, floored at 0) and
returns:
- `callPct = COOP_CAPITAL_CALL_PCT = 0.1`;
- `amountCents = capitalCallCents(equity, 0.1)` - integer cents (rounding owned by the coop
  helper);
- `dueDay = today + COOP_CAPITAL_CALL_NOTICE_DAYS (14)`, wrapped into the crop year, with
  `dueYearIndex` incremented when it wraps.

The call id is `COOPCALL-ENGINE-<dueYearIndex>` and the scheduled item stores the integer
amount. Callers cannot set the percentage: `callPct`/`call` are ignored and echoed.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Amount is 10% of persisted equity | `coop.ts#COOP_CAPITAL_CALL_PCT`; `#coopCapitalCallTerms` | source-verified |
| Integer cents and year wrap | `#coopCapitalCallTerms` | source-verified |
| Caller percentage ignored | tool handlers | source-verified |

## Verdict

Fully functional.
