# Stage 4 — Phase caps

The agent books jobs across phases and must trust that per-phase caps are enforced at settlement so ancillary income cannot dominate the benchmark. **This is the strongest part of the loop.** `cappedAncillaryIncomeCents` and `ancillaryDominanceGuard` have live callers, caps are tracked cumulatively on the `extendedSystems.ancillary` seam, and a second same-phase call adds no cash. The seed-1 probe clamped a 100,000-cent caller gross to the 6,000-cent morning cap.

## What works

- `PHASE_CAP_CENTS` publishes 6,000 (morning), 9,000 (afternoon), 4,500 (evening) and 3,000 (night) cents, with `phaseAncillaryCapCents` throwing on an unknown phase (`src/farmbench/engine/ancillary-income.ts:21-36`). `cappedAncillaryIncomeCents` returns `{incomeCents, capped}` (`:55-64`) and `ancillaryDominanceGuard` reports `gross >= cap` (`:168-179`). [[lat.md/enterprise-economics#Ancillary income]]
- The handler calls both: `dominanceTripped = ancillaryDominanceGuard(grossCents, phase)` (`finance.ts:1838`) and `capped = cappedAncillaryIncomeCents(grossCents, phase)` (`:1850`), with night mapped to `evening` (`:1835-1837`).
- Cumulative enforcement is real: `prior = state.extendedSystems?.ancillary` (`:1839`), `samePhase` compares `capPhase/capDay/capYearIndex` (`:1840-1843`), `alreadyRecorded` accumulates (`:1844-1846`), `remainingCap = max(0, cap − alreadyRecorded)` (`:1847-1848`), and `recordedCents = dominanceBlocked ? 0 : min(capped.incomeCents, remainingCap)` (`:1849-1853`). The reinvested seam is written back at `:2034-2045`.
- Tests confirm: `tests/unit/tools/tier0-money-exploits.test.ts:39-60` asserts the second same-phase call returns `OK` (no rollback), adds zero cash and leaves `recordedThisPhaseCents === 6000`; `tests/unit/engine/waste-ancillary-income.test.ts:111-120` checks the cap table and dominance boundary; `tests/unit/engine/extended-systems-acceptance.test.ts:668-673` checks the same mechanics. [[lat.md/validity#Publication gates]]

## What is broken or missing for an AI agent

- **Dominance guard is mostly a notice mechanism, not the enforcement.** The actual clamp is `min(capped.incomeCents, remainingCap)` (`:1850-1853`); `dominanceBlocked` only forces zero when `dominanceTripped && remainingCap === 0` (`:1849`), a condition already implied by the cap. Its other effect is the `ANCILLARY_DOMINANCE` notice (`:2016-2033`, code from `engine/finance-system.ts:58`) and a nightly `ANCILLARY_INCOME` notice for any ancillary seam (`engine/finance/compliance-night.ts:238-252`). An agent treating `dominanceTripped:true` as "income was blocked" would misread the first capped job, which still paid the cap (probe: `dominanceTripped:true` yet +6,000 cents).
- **Cap state is not observable before acting.** `phaseCapCents`, `recordedThisPhaseCents` and `capPhase` are returned only in the tool result (`:1925,2068`) and stored in the seam (`state/types.ts:219-225`); `buildObservation` has no cap view (see stage 1), so an agent cannot choose a fresh phase without reading tool results from prior calls.
- **The cap is per phase, not per job.** Because `cappedAncillaryIncomeCents` clamps gross, a single oversized caller-supplied job (stage 2 F-01) consumes the entire phase cap in one call, starving legitimate neighbours; there is no per-offer or per-client allocation. [[lat.md/tool-domains#Schema fallbacks]]
- **Costs are not capped with the income.** Only gross is clamped; caller-supplied cost amounts (`:1855-1870`) can exceed the cap and drive a real cash debit, so "cap" does not bound the strategy's downside.

## How to fix

1. Simplify the wiring: enforce the cap solely through `remainingCap`, and keep `ancillaryDominanceGuard` purely as an observation/notice signal; rename `dominanceBlocked` to `capExhausted` so an agent is not misled.
2. Expose `phaseCapCents`, `recordedThisPhaseCents` and `remainingCapCents` in `buildObservation` and on `get_finance_status`, so the agent can plan bookings before the call.
3. Allocate the cap per listed offer/client where the offer gate is active, and validate cost fields against catalog-derived ceilings.

## Evidence

Source-verified: `src/farmbench/engine/ancillary-income.ts:21-36,55-64,168-179`; `src/farmbench/tools/registry/finance.ts:1835-1853,1925,2016-2045,2068`; `src/farmbench/engine/finance-system.ts:58`; `src/farmbench/engine/finance/compliance-night.ts:238-252`; `src/farmbench/engine/state/types.ts:219-225`; `tests/unit/tools/tier0-money-exploits.test.ts:39-60`; `tests/unit/engine/waste-ancillary-income.test.ts:111-120`; `tests/unit/engine/extended-systems-acceptance.test.ts:668-673`. Seed-1 probe (ran): first call `grossCents:100000 → recordedCents:6000`, `phaseCapCents:6000`, `dominanceTripped:true`, `cappedCents:94000`, cash +6,000; a later same-phase call recorded 0. [[lat.md/simulation#Phase clock]]
