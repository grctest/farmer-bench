# Gate 9 — Settled and durable

## Trace tuple

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Milk settlement | quantity × multiplier, integer cents | `milkSettlementValueCents` (`dairy-operations.ts:1151`) | source-verified |
| Dumped loss | posted loss / livestock_sales credit | `livestock-tick.ts:632-659`, `dumpedMilkLossCents` (`dairy-operations.ts:1168`) | source-verified |
| Head/value removal | single path | `removeHeadAndValue` (`lat.md/livestock.md:19`) | committed-artifact |
| Disposal single-writer | keyed per death movement | `advanceDisposalCompounding` (`livestock-husbandry.ts:1675`) | source-verified |
| Ledger | double-entry | `postLedgerEntry` (`livestock-tick.ts:645`) | source-verified |
| NAV | livestock par / 0.85 | `computeNav` (`scoring.ts:777`), `:798` | source-verified |
| Score | dual basis | `scoreFarmRun` (`scoring.ts:1028`) | source-verified |

## Verdict

Functional. Milk quantity, dumped share, cash and NAV post once; the dump posts an integer-cent loss and the disposal charge is once-keyed.
