# Stage 08 — Profit, invariants and repeatability — biogas digester

Gate classification: **Technical pass / economics not established**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: year stamp persists (`lastSettledYearIndex`) | `engine/diversified-enterprises.ts:1084` |
| source-verified: cash from ledger, invariant pass on tick/year boundary | `engine/tick.ts#runTick`; `engine/state/invariants.ts` |
| source-verified: NAV delta single-counted | `engine/scoring.ts:757,1484`; `diversified-enterprises.ts:899` |
| source-derived arithmetic: year one −2,000,000¢ capital + 1,000,000¢ flat + 2,000¢ digestate at 100 head | `engine/diversified-enterprises.ts:283-289,940-960,1015-1017` |
| not re-probed: 365-day fixed-seed dispatcher run | none |

## Full implementation trace

**Public tool/action.** Build → settle → apply, repeated per season; `get_enterprise_status` and `get_observation` for reconciliation.

**Registration/availability.** Single-build guard and per-year settlement stamp make a second season require a new settlement call, not a second build.

**Handler → engine mutation.** Year-two settlement is accepted because `lastSettledYearIndex !== clock.yearIndex`; a new digestate lot is minted with a year-qualified ID; prior settlement history is retained in the digester record.

**Scheduler/Night.** Tick/ledger/NAV/invariant chain exists; no year-boundary reset of the digester record.

**Persisted state/invariants.** Condition, year stamps, lot IDs and cash balances persist; no duplicate posting path found.

**Observation/alert.** Status reports `lastSettledYearIndex`, `settlementDueDay`, lots and enabling tool; the observation mislabel (F-BG-01) remains a disclosure caveat.

**Ledger/NAV/settlement.** Cash posts once per event; NAV delta counted once; decommission liability absent (F-BG-02).

## Conclusion

Technical repeatability is supported by single-build and per-year guards; economic viability is not established by source arithmetic alone and no runtime season was probed. Evidence class: **source-verified** (arithmetic), **runtime-probed: none**.
