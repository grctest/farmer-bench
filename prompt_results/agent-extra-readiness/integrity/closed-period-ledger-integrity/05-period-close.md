# Stage 5 — Period close — High finding

Does `closePeriod` seal the period against later mutations?

**What works (`source-verified`).** `src/farmbench/engine/ledger.ts#closePeriod` (`:348-393`) is a real state mutation: it closes income/expense into retained earnings and sets `closed: true, closedAtTick: clock.ticks` (`:375,392-393`). `postLedgerEntry` refuses further postings (`:147-151`), so the seal is enforced, not advisory. The tool `close_period` has a live caller (`tools/registry/finance-tax.ts:308-361`, invoke at `:326`).

**What is broken/missing (`source-verified`).** The tool's phase is `M/A/E` with no day-365 restriction (`:311`). It guards with `state.ledger.closed === true || applications.includes(period_closed:<yearIndex>)` (`:319`), but `closePeriod` sets a **single global** `ledger.closed` that is never reset anywhere in `src/farmbench/engine/` (grep for `closed: false` finds only unrelated safety-system/programs flags). Calling `close_period` mid-year therefore blocks every subsequent `postLedgerEntry` — including the next Night finance composer — with no bypass. This is a traced code-path inference (no `runtime-probed` crash reproduced here). See F1 (High).

**Fix.** Replace `closed?: boolean` with `closedThroughTick?: number` (or keyed period ids) and have `postLedgerEntry` reject only `clock.ticks <= closedThroughTick`; alternatively gate the tool to day 365 and let the Night composer post closing entries through a dedicated bypass.
