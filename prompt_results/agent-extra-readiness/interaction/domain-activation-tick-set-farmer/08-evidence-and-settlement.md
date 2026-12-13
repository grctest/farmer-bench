# Stage 8 - Evidence and settlement over a 365-day year

## Design intent

The prompt's lens: a fixed-seed 365-day year should produce observable evidence
that domains grow while the tick-system set never changes, and settlement should
not depend on the capability check being cosmetic.

## What the code does

- A crop year is 365 days x 4 phases = 1,460 ticks; `advancePhase`
  (`src/farmbench/engine/clock.ts:99-127`) rolls day and year and is the only
  clock authority; `clockAtTick` (`:71-95`) reconstructs it.
- Domain evidence is available every observation (`observe.ts:3668-3669`), and
  tool results name created entities (colony id, herd id, pond id, machine id).
- Tick-set evidence is the assertion path (stage 6), not a stored artifact: a
  drift throws during the tick.
- Settlement (ledger, NAV) is independent of `activeDomains`; the capability
  assertion runs only when validation is on (`facade.ts:336-339`) and cannot
  change any number because it cannot throw (stage 3).

## What works

Over a full year the agent can observe `domains` before/after a purchase and can
trust that the system set is asserted every phase. Because the system set is
options-derived, a year with many enterprise additions still runs one physics.

## What is broken or missing

- There is no committed full-season artifact for a pivot (no scripted scenario in
  `src/farmbench/runner/scenario-library.ts` named for domain activation; grep for
  "domain" scenarios returns none), so season-scale evidence is absent.
- The observation's `systems` field actively misleads during the year (F1), so
  the one agent-facing artifact that should show "set unchanged" shows the
  opposite at the moment of activation.
- Whether the enlarged domain set profits the farm is outside this lens and was
  not measured.

## How to fix

1. Fix F1 so the observation reports the asserted set.
2. Add a fixed-seed scripted scenario (seed 1, standard opening) that establishes
   an apiary on day 30, files an MMP or builds a pond later, and records
   `domains` and `systems` at each step plus the end-of-year NAV and state hash;
   store it under `prompt_results/`, never as a new golden without an explicit
   update (per repo policy `scripts/check-golden-updates.ts`).
3. Add a unit test asserting `get_observation.systems` equals
   `standardSystemNames(sessionOptions)` for a session, and that it does not
   change after a purchase.

## Runtime status

Not re-probed. No 365-day run, dispatcher probe or model provider was executed
in this audit.
