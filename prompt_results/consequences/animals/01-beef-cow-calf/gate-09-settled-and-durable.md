# Gate 9 — Settled and durable

Head removal, lot provenance, cash, receivables, vet liability, disposal fine and NAV must
post once and survive snapshots, replay and year rollover.

## Trace tuple

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Ledger | double-entry postings | `postLedgerEntry` (`ledger.ts`, used `livestock-tick.ts:645,687`) | source-verified |
| Head/value removal | single removal path | `removeHeadAndValue` (`lat.md/livestock.md:19`) | committed-artifact |
| Mortality write-off | asset credit / write-off | `settleMortality` (`livestock-tick-helpers.ts:363`) | source-verified |
| Disposal single-writer | settlement key per death movement | `advanceDisposalCompounding` (`livestock-husbandry.ts:1675-1731`), `MAX_DISPOSAL_SETTLEMENT_KEYS` (`:1665`) | source-verified |
| NAV | livestock bucket at par (holding) / 0.85 (forced) | `computeNav` (`scoring.ts:777`), `FORCED_LIQUIDATION_HAIRCUTS` (`scoring.ts:798`) | source-verified |
| Score | opening/terminal NAV, profit, outcome basis | `scoreFarmRun` (`scoring.ts:1028`) | source-verified |

## Verdict

Functional. The disposal charge is guarded by a persisted single-writer key set so a
Night re-run cannot double-post, and NAV includes livestock as a scored asset. Dumped/refused
value settles through posted loss entries rather than silently vanishing.
