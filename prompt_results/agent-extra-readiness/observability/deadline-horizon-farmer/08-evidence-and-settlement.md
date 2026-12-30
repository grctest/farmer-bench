# 08 — Evidence and settlement

## Scope

Does a fixed-seed 365-day year produce observable evidence that deadlines arrive
in time, or is the mechanic cosmetic?

## What the docs promise

- `lat.md/finance.md#Obligations, tax, and bankruptcy` — obligations and insured
  dates settle through the ledger; insurance premiums are billed at Night; the
  RMA calendar is converted once to run days.
- `lat.md/tools.md#Observations` — deadlines are a per-round projection of
  persisted state, not a second counter.

## Year-scale evidence available in the tree

- `docs/reference/scripted-year-baseline.json` (`kind: reference-year-baseline`,
  `driver: scripted_farm_year`, `days: 365`) is the committed seed-1 reference:
  the seed-1 attempt is `outcome: completed`, `openingNavCents: 35,110,638`,
  `terminalNavCents: 12,064,668`, `profitCents: -23,045,970`, `finalHash:
  362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b`.
  This pins the *end state* of a seed-1 year; the committed artifact does not
  contain a per-day deadline trace, and the scripted driver does not record
  `Observation.deadlines`.
- A full 365-day **live dispatcher** year was not run in this audit: the
  environment costs ~10 s+ per simulated day (~1 h for a full year). Per the
  audit instruction, shorter seed-1 probes plus source verification plus the
  committed seed-1 artifact stand in for year-scale evidence; this limitation is
  recorded in [verification.md](verification.md).

## Observed evidence on a seed-1 run

- Deadline foresight is live, not cosmetic: on a fresh seed-1 run the observation
  exposes the 14-day cash-flow wall (54,000 c lease rent) and 7 named deadlines
  on day 1; the lease notice appears exactly 60 days before day 185 (probe-04),
  and the RMA Dec 10 cutoff is visible from day 1 (probe-04/05).
- The clock-injected day-130 state shows both horizons merged with no long-row
  drop (18 rows; probe-05).
- One live simulated day (probe-07) shows the lease rent settling in the Night
  pass, writing the once-key and clearing the deadline row the next morning.
- `probes/probe-08-evidence-and-settlement.seed1.ts` (output
  `probe-08-evidence-and-settlement.seed1.out`) records the committed seed-1
  artifact and shows that a seeded contractor booking and machinery lease
  payment 20 days out are present in `get_upcoming_obligations` but absent from
  `observation.deadlines` (the 3-day scheduled policy is documented; see F8).

## Verdict

**Partially supported.** Settled payables do change the observation state
(lease rent), and named horizons arrive early enough to act for the lease
notice and RMA dates. However:

- No 365-day deadline trace exists in the repository and no committed seed-1
  artifact asserts that every deadline arrived in time.
- Several deadline rows cannot be discharged by any action (premium due,
  certification expiry), and others never clear after the action
  (lease notice, generic RMA rows).
- The Dec 10 cutoff's presence 284 days out is not a 60-day horizon.

So the mechanic is real (state-backed and observable) but not fully settled as
an end-to-end deadline loop.

