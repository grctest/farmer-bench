# Gate 7 — Recoverable at real cost (strawberry)

Prune, thin, harvest, sell and remove are reachable, bounded and charged once; no action silently restores full grade, unhaircut value or establishment value.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Five paid tools with acre-scaled costs: establish 600,000¢, prune 12,000¢, thin 18,000¢ per acre; harvest/sell/remove priced by outcome | `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES`, `#perennialBlockToolEntries` |
| Registration/availability predicate | `INSUFFICIENT_FUNDS` blocks unpaid care; owner-hour cap blocks over-capacity days; windows block late care | `src/farmbench/engine/perennial-blocks.ts#pruneBlock`, `#thinFruit` |
| Handler | Each success posts exactly one labor ledger line and patches exactly one stamp set | `src/farmbench/engine/perennial-blocks.ts#applyBlockWork` |
| Engine mutation | Prune only sets `lastPruneYearIndex/Day`; thin only sets thin stamps + `cropLoadPct`; harvest only mints the lot | `src/farmbench/engine/perennial-blocks.ts#pruneBlock`, `#thinFruit`, `#harvestBlock` |
| Scheduler/Night caller | `chargePerennialHours` charges 2/2/3/2 hours once per success; failed calls charge nothing | `src/farmbench/tools/registry/perennial-blocks.ts#chargePerennialHours` |
| Persisted state | Residual damage persists: history keeps low scores, so biennial and grade effects outlive the recovery year | `src/farmbench/engine/perennial-blocks.ts#recordBlockYield` |
| Observation/alert | Post-recovery `perennialBlockView` still shows the low-score history through the factor; alerts clear only for worked stamps | `src/farmbench/engine/perennial-blocks.ts#perennialBlockView` |
| Recovery action | Bounded once-only effect: second prune/thin same year refused; second harvest refused (`ALREADY_HARVESTED`); retry of sell consumes the lot | `src/farmbench/engine/perennial-blocks.ts#harvestBlock`, `#sellPerennialFruitLot` |
| Buyer/disposal gate | Removal salvages worn resale only (`salvageBasis: structure-resale`), never the 600,000¢/ac establishment cost | `src/farmbench/engine/perennial-blocks.ts#removeBlock` |
| Ledger/NAV settlement | Each recovery posts one ledger line; cash re-derives from the ledger, so retries cannot double-charge | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

MISSING — skipped harvest has no recovery cost at all: no penalty, no replant, no
cleanup, and no cold-chain cost for held fruit (gaps F-C3/F-C5). Frost/disease/stand
damage cannot be recovered because it cannot occur (F-C1/F-C2).

Verdict: **Partially functional**

Evidence class: source-verified
