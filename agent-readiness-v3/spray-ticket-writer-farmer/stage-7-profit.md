# Stage 7 - Profit

**Question:** over a fixed-seed 365-day year, do complete tickets earn more than sloppy ones through drift charges and breaches, or are they cosmetic?

## Intended behavior

`lat.md/agent-readiness#Agent readiness audits` says persona audits measure which public tools reach real state mutations across a 365-day season and whether the loop is profitable. `lat.md/validity-evidence#Baselines` and the root `README.md` state that the scripted 365-day reference is reproducibility evidence, not a profitability guarantee. For this persona, precision should pay through lower complaint odds, avoided breach fines, and exact execution; vagueness should cost through rework hours and drift liability.

## What works now

- The inputs to spray economics are live and priced: chemistry is debited at lot cost (`crop-operations.ts:497-516`), label violations are recorded and fined at Night (seed-1 probe: 4000c rainfast, 5000c label), drift complaints damage neighbour standing by 12 each (`community.ts:196-208`), and efficacy/weed-seedbank changes alter crop quality downstream (`crop-operations.ts:632-713`).
- Drift complaints and label fines are seed-addressable and replayable (`src/farmbench/core/rng.ts#RNG_STREAMS`), so the cost side of a spray program is deterministic.
- `lat.md/tool-domains#Work-order tools` notes work orders bind or queue rather than charging a `proposed` order that never runs (F-12, FIXED); the seed-1 probe confirmed both activation and queued completion.

## What is broken or missing now

1. **No ticket-dependent cash flow (F-02/F-03/F-04/F-05).** Complete and blank tickets produced identical complaints (one apiary complaint each), identical apiary standing (38), and identical violation kinds in the seed-1 two-run comparison. No `spray_drift` stop-breach violation, no rebook hours, no efficacy bonus, and no drift discount were ever posted. A ticket can change only the inert `instructionAudits.vagueFlag` and an unread `stopRule` field in `effectData`.
2. **No profitability floor (F-11, still-open).** `docs/reference/scripted-year-baseline.json` records seed 1 at `profitCents: -5,634,594` (opening NAV 26,586,000c, terminal 20,951,406c), seed 2 at -5,100,325c, seed 3 at -4,928,778c. The reference driver does not write spray tickets at all, and no combination of ticket fields can move NAV because they are not consumed. This matches the cross-persona residual in `lat.md/agent-readiness#Final remediation pass` - profitability floors and fixed-cost/yield calibration remain open pending external economic data.
3. **No ticket lever or NAV bucket.** `get_profit_levers` (`src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`) publishes revenue/cost levers with prerequisite tools; none names a spray-ticket action, and `src/farmbench/engine/scoring.ts#computeDetailedNav` has no bucket for documentation or avoided liability. `lat.md/tools#Observations` promises labelled opportunities, but the seed-1 observation's four opportunities are poultry/bees/other enterprises, never ticket quality.
4. **A precise rate can crash the year outright (F-07).** The fractional-rate invariant failure in stage 6 means the most ticket-like behaviour - a precise 1.5 L/ac rate - ends the run before profit is even scored. This is a hard blocker for the persona's natural play pattern.

## Verdict

A 365-day seed-1 year does **not** reward complete tickets or punish sloppy ones through economics. The ticket tech tree is not cosmetic in design - the helper module is explicit about precision paying - but it is cosmetic in the shipped dispatcher path. The only realized spray economics come from rate/setup/weather/label mechanics that the ticket does not touch.

## Exact fixes

- Land F-01 through F-06 so ticket completeness, drift terms, stop breaches, instruction grade, and applicator skill all post real ledger/state effects; then add a regression comparison that two identical seed-1 seasons differing only in ticket completeness produce different complaint counts, violation counts, or cash.
- Fix F-07 before any profitability work: a precision persona must be able to use fractional label rates without crashing the next tick.
- After ticket economics are live, extend `get_profit_levers` and `src/farmbench/engine/observe.ts#buildObservation` opportunities with a ticket-quality lever naming `spray_field`, and add a NAV bucket or score component for avoided drift liability if product requirements call for it.
- Profitability calibration itself needs external economic data and is a product decision; do not invent arbitrary constants. Record the residual in `agent-readiness-v2/README.md`-style cross-persona docs rather than forcing a floor here.
