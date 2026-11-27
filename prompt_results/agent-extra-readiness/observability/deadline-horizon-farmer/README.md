# Audit index — deadline-horizon farmer

**Lens:** do payables, named contract dates and the RMA cutoff enter the observation deadlines slice early enough to act?
**Verdict:** **PARTIAL — long horizon is merged (works), but the deadline slice contains a duplicate RMA id for most of the year and one unfiltered far-future entry.** Source-verified live callers plus a fixed-seed day sweep.

## Evidence protocol
- **Source-verified** = exact file/symbol + live caller chain.
- **Runtime-probed** = `node --experimental-strip-types` (Bun shim), validated catalog + canonical opening from `buildStartingState`, direct `buildObservation(state, {seed:'1'})`, with `state.clock.day` swept over `[1,283,284,300,344,350]`. **No `farmbench run --seed 1` dispatcher probe and no provider call** were executed.

## Stage documents
1. [stage-01 — Tool exposure](stage-01-tool-exposure.md)
2. [stage-02 — Obligation source](stage-02-obligation-source.md)
3. [stage-03 — Payable window](stage-03-payable-window.md)
4. [stage-04 — Named deadlines](stage-04-named-deadlines.md)
5. [stage-05 — Deadline slice](stage-05-deadline-slice.md)
6. [stage-06 — Action](stage-06-action.md)
7. [stage-07 — Feedback](stage-07-feedback.md)
8. [stage-08 — Evidence and settlement](stage-08-evidence-and-settlement.md)

## Headline findings
See [findings-and-fixes.md](findings-and-fixes.md): 1 High (duplicate `insurance:rma:dec10_cutoff` deadline id days 284–365+6), 1 Medium (unfiltered RMA entry leaks a 343-day-out deadline at day 1), 2 Low (window constants differ from prose; enabling tool coverage partial).

## Scope
`lat.md/tools.md#Observations` and `lat.md/finance.md#Obligations, tax, and bankruptcy` checked; farmer home life/succession excluded.
