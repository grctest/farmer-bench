# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that the hub gates every mutation, or is the hub cosmetic?

## Intended contract (docs)

`lat.md/simulation.md#Simulation core` (lines 3–5): ordered, seeded, invariant-checked phase ticks make runs comparable. `lat.md/design-decisions.md#Determinism first` (lines 7–11) and `#Hash order` (lines 25–29) promise bit-identical replay and fixed hash order. `lat.md/scoring.md#NAV and outcomes` (lines 7–11) says NAV and outcome are derived from the committed state. `lat.md/runner-scripts.md#Scripted farm driver` (lines 7–11) describes the deterministic scripted year used for the published reference.

## Observed result

| Probe | Result |
|---|---|
| `bun run farmbench run --seed 1` | exit 0, `steps: 1460`, `navCents: 20052656`, `finalHash: 21cf24d5c9e9879c2f532dc00492668aee4966954d0a8b2311aa64dcece62015` |
| Instrumented 365-day persona session | `transitions: 1458`, `finalClock: {yearIndex:1, day:1, phase:'morning', ticks:1460}`, `guardError: null` |
| Hub evidence from that year | `hubCallsTotal: 2560`, `domainCallsTotal: 366`, `delegatedAdvancedCalls: 2560`, ratio 1 |
| `bun run farmbench run --seed 1 --driver scripted_farm_year` | **exit 1**, `Canonical JSON does not allow values of type undefined` |

## Interpretation

The year completes deterministically and the hub is demonstrably active: every one of the 2560 hub calls also ran the advanced-systems delegate, and the ledger/clock/work-order checks in `assertStateInvariants:89-149` reject real corruption (stage 7). The hub is therefore **not cosmetic** — it aborts settlement when state is invalid.

But the seed-1 year does **not** produce observable evidence that *every mutation boundary* is gated:

- The 2560 calls are concentrated where the code path happens to invoke the hub — 1828 in evening→night settlement, 364 + 365 via the scheduler system's own call, 0 on `end_day` cascades — not at the dispatcher tool commit seam (stage 2) or persisted reads (stage 5).
- The agent-visible artifacts (`Observation` with 31 keys, 408 tools, CLI help) expose no hub invocation count, last check, or rejection reason (stage 1), so the evidence exists only in an instrumented probe.
- `assertDomainCapabilities` ran 366 times, not 2560, so cross-boundary capability guarantees are not coextensive with the hub (stage 6).
- The scripted driver that would regenerate the published reference evidence cannot complete on seed 1 with the current tree (error above), so the benchmark's own reproducibility artifact cannot be refreshed from the public surface. The no-op year remains deterministic and is the only clean full-year evidence available.

## What works

- Determinism and hash order hold for the no-op year: 1460 steps, stable final hash and NAV on repeatable seed 1.
- The full persona year reaches tick 1460 without a spurious invariant rejection, so the hub is not over-firing on valid standard-play state.
- When a real violation is injected, the season stops before a new committed tick (stage 7).

## Fix

1. Emit boundary-level evidence: add a bounded `integrity` counters field (`hubCalls`, `toolCommitChecks`, `persistedReadChecks`, `lastRejection`) to `src/farmbench/engine/observe.ts#buildObservation`, fed by the hub wrapper introduced in stages 2 and 5. Then a seed-1 year becomes self-describing evidence rather than requiring `mock.module`.
2. Fix the scripted-driver `undefined` serialization (adjacent finding F8 in `findings-and-fixes.md`) and regenerate `docs/reference/scripted-year-baseline.json` with `bun run reference:year`, then verify with `bun run reference:check`.
3. Add a golden/CI probe asserting that hub calls occur at all four boundary classes per seed-1 year, not only during Night finance.

## Evidence citations

`lat.md/simulation.md#Simulation core:3-5`; `lat.md/design-decisions.md#Determinism first:7-11`, `#Hash order:25-29`; `lat.md/scoring.md#NAV and outcomes:7-11`; `lat.md/runner-scripts.md#Scripted farm driver:7-11`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants:89-149`; seed-1 probe fields `season.*`, CLI outputs above.
