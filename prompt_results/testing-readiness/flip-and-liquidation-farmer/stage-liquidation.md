# Stage: forced-liquidation haircut

Whether terminal liquidation applies the documented haircut exactly once.

## Evidence matrix

| Concern | Tool/schema | Registration/availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Source symbol (file:line) | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Haircut table | n/a | n/a | `FORCED_LIQUIDATION_HAIRCUTS` | none | none | none | n/a | NAV buckets | `src/farmbench/engine/scoring.ts:798-820` | source-verified |
| Single fold | n/a | n/a | `navCore` → `assembleNav` | none | none | none | n/a | one haircut per bucket | `scoring.ts:767-774` | source-verified |
| Forced basis | n/a | n/a | `forcedLiquidationBreakdown` | none | none | none | n/a | `navCore(..., FORCED_LIQUIDATION_HAIRCUTS)` | `scoring.ts:1107-1113` | source-verified |
| Policy hash | n/a | n/a | `SCORING_POLICY_HASH` | none | none | provenance | n/a | includes table | `scoring.md` / `scoring.ts:859-869` | source-verified |
| Terminal payout | n/a | final window | `terminalSettlementPayout` | none | n/a | balanced postings | n/a | payout clamped ≥0 | `scoring.ts:1430-1485`; `season/attempt.ts:155-170` | source-verified |

## Trace

- Both bases are produced by the same `navCore` fold; the forced basis passes
  `FORCED_LIQUIDATION_HAIRCUTS`, the holding basis passes `RAW_HAIRCUTS`
  (all ones) (`scoring.ts:777-783,1107-1113`). Because the table is selected
  once per fold and applied in `assembleNav`, no bucket is haircut twice.
- The haircut table is part of `SCORING_POLICY_HASH`, so an edit invalidates
  provenance (`scoring.ts:859-869`).
- `terminalSettlementPayout` clamps `payoutCents` to
  `max(0, min(grossPayout, residualAssets))` and only settles inside the
  liquidation window (`scoring.ts:1469-1480`).
- `lat.md/glossary.md:19-21` warns not to subtract the haircut twice: the table
  stores the retained fraction.

## Conclusion

Fully functional by source reading.
