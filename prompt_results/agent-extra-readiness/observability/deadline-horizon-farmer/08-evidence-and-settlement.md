# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that every deadline arrives in time, or is the mechanic cosmetic?

## Intended contract (docs)

`lat.md/glossary.md#Simulation terms` (lines 9–11): 365 days × 4 phases = 1460 ticks. `lat.md/design-decisions#Determinism first` (lines 7–11): seed-addressed draws and canonical ordering make replays bit-identical. `lat.md/tools.md#Observations:25` is the guarantee under test: named dates on a 60-day horizon, payables within three days.

## What works — the mechanic is live and observable

`--seed 1` full-season probe (`trace.ts`) advanced exactly `1460` ticks to `{"yearIndex":1,"day":1,"phase":"morning"}`. Reading `buildObservation` every morning produced 729 morning samples and 23 public-tool confirmations (`PUBLIC day 1/125/150/184/185/186/300/343/344/345/365`). Findings:

- Lease notice and renewal first appear on day 125 at `daysUntil:60` and stay through the day-185 action window — a real 60-day foresight signal, not a post-deadline reveal.
- Insurance policy dates (after enrolling) surface at 56/36/5 days out (`action3.ts`), contract delivery at 55 days (`contract2.ts`), tax/ compliance/safety/labour at 60 days (`trace.ts` named-kind table).
- Settlement is real: giving notice terminates the lease at renewal (`action3.ts` `A_SETTLE terminated:[true]`), enrolling insurance creates a policy, signing a contract creates a contract. These post ledger/state changes, so the mechanic is not cosmetic.
- The RMA Dec-10 cutoff (`dec10CutoffDay = 344`, `calibrated-finance.ts:159`) is present every day and its `daysUntil` decreases monotonically (343 → … → -21), so an agent can see the window closing.

## What is broken or missing for an AI agent

- The year produces **evidence of visibility but not of actionability or closure**: the two most important named dates (lease notice, contract/insurance dates) carry no `enablingTool`, and the lease deadline never clears after a successful action (Stages 6–7). An automated audit that greps the slice for `lease_notice` would pass, yet the affordance is advisory-only.
- The RMA entry appears 343 days early (Stage 5), so "arrives in time" is trivially true but the horizon is wrong; the signal is indistinguishable from permanent prompt noise across the season.
- FSA program/contract dates (`fsa_election` day 30, `fsa_acreage_report` 137, `fsa_payment` 215) exist only in the opt-in `get_upcoming_obligations.deadlines` helper (`diverge.ts`), so a season driven purely by `get_observation` has **no evidence** that those named dates ever entered the slice.
- No shipped probe asserts these properties: the deadline slice is exercised only incidentally by observation tests; there is no seed-1 regression that checks "named lease/RMA/contract date appears ≥ 60 days before its action, carries an enabling tool, and clears after settlement."

## Fix

Add a provider-free fixed-seed test/probe that (a) asserts each named kind first appears at `daysUntil == 60`, (b) asserts every named deadline carries a non-null `enablingTool` that is registered, (c) asserts a discharged deadline leaves the slice, and (d) asserts no named deadline exceeds 60 days out (RMA included after F4). Ship the probe output as evidence alongside `docs/reference/scripted-year-baseline.json`.

## Evidence citations

`--seed 1` probe `trace.ts` (`TRACE days 729`, `FINAL ticks 1460`, named-kind table, `insurance_claim_cutoff` count 741 / max 343 / min -21, `HORIZON_VIOLATIONS count 0`), `diverge.ts`, `action3.ts`; `lat.md/glossary.md#Simulation terms:9-11`; `lat.md/design-decisions#Determinism first:7-11`; `lat.md/tools.md#Observations:19-25`; `src/farmbench/engine/observe.ts#buildObservation:667`.
