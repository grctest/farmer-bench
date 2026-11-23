# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year show each ecosystem credit credited once, or can the two paths double-credit?

## Intended contract (docs)

`lat.md/simulation.md#Phase clock`: four phases per day, 365 days per crop year (1460 ticks). `lat.md/scoring#NAV and outcomes`: NAV is the single source of truth. `lat.md/validity-evidence.md#Baselines`: fixed-seed runs are reproducibility evidence. `README.md` notes the shipped scripted driver is a regression tool, not a profitability claim.

## What works

- Seed-1 365-day probe drove `createRun({seed:'1'}) → createSession → invokeTool` for exactly 1460 ticks (`finalClock: {yearIndex:1, day:1, phase:'morning', ticks:1460}`), enrolling and settling `ECO-0-1-1` on day 1.
- Final ledger: `settlementPostings: ['Ecosystem credits ECO-0-1-1']`, `registryPostings: ['Ecosystem registry ECO-0-1-1']`, `autoSettlePostings: []`, `otherIncomeDeltaCents: 324000`. One credit posting for one verified eligibility — no double-credit in the seed-1 year.
- The record kept `note: 'credits settled'` through the year; a second explicit call in the same probe family returned `ALREADY_SETTLED` and added no posting.
- The 4500-tick multi-year probe (past the year-3 contract end) also ended with exactly one settlement posting, so at-most-once survived the point where the Night path is supposed to fire.

## What is broken or missing for an AI agent

- **One of the two paths never fires in the scored default ruleset** (stage 3). The 365-day evidence therefore proves the explicit tool is idempotent, not that the dual-path contract is enforced.
- **The 365-day horizon cannot exercise the Night path even when wired** — shortest contract is 3 years. A full at-most-once demonstration requires a multi-year advance, which the shipped CLI/dispatcher treats as out of the one-year horizon.
- **Post-year NAV is stale.** The year-end `get_ecosystem_markets` still reports `navCents: 321500` for the paid record, so a year-end score review would double-count value.
- **A realism_v1 end-to-end year was not obtained** within the probe budget (300 s timeout on grid ticks); this is a coverage gap in the evidence, not a passing result.

## Fix

1. Wire standard-ruleset `ecosystemPrograms` and add a `--years 4` dispatcher probe that asserts explicit-then-Night and Night-only each produce exactly one posting and that a combined run produces one.
2. Add a 1-year ecosystem program to the catalog (or a verification/settlement cadence tied to `lastVerificationYearIndex`) so the Night settlement seam is reachable inside the scored horizon.
3. Make `ecosystemNavCents` note-aware so year-end NAV does not double-count a settled credit.
4. Optimize realism grid ticks or reduce the probe grid (`--cellM 10`) so the wired path is observable end-to-end.

## Evidence citations

`lat.md/simulation.md#Phase clock:7-11`; `lat.md/scoring.md#NAV and outcomes:7-11`; `lat.md/validity-evidence.md#Baselines:7-11`; `README.md:3-9`; `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents:313-321`; probes `probe-06-year-and-comparator.ts` (1460 ticks), `probe-04-dual.ts standard yes/no 4500`, `probe-05-lifecycle-guard.ts`.
