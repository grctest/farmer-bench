# Stage 3 — Night tick boundary: does the multi-phase Night settlement drive a hub check after its batched mutations?

Prompt stage: §3.3 "Night tick boundary — does the multi-phase Night settlement drive a hub check after its batched mutations?"

## Contract as documented

- `lat.md/simulation.md#Tick ordering` (:19-23): `runTick` advances the clock, runs systems in `CANONICAL_SYSTEM_ORDER`, then checks invariants. `endPhase` "resolves the season cadence to night-only (or whenever `validateAlways` is set) and forwards `validate: false` on the other phases, so the default season scans every subsystem once per day rather than on all 1,460 ticks".
- `lat.md/simulation.md#Farm state and invariants` (:37-39): `assertStateInvariants` is reached from `endPhase` on the night close (or `validateAlways`) and on snapshot reads.
- `lat.md/design-decisions.md#Comparability contracts` (:27): "validation may be skipped only on a cadence that already covers every subsystem, which is why the facade ties the default to the night-close phase".
- `lat.md/public-api.md#Settings` (:41) and `lat.md/cli-and-operations.md#Verification depth` (:71): `FARMBENCH_VALIDATE=always` requests validation at every phase boundary.

## The actual tick path

`runTick` (`src/farmbench/engine/tick.ts`, :83-120):

```ts
let current = { ...state, clock: advancePhase(state.clock) };
for (const system of systems) current = system.run(current, systemContext);
assertSummaryInvariants(current);                    // always, :109
if (FARMBENCH_VALIDATE_SUMMARY) { ...notice check... } // env, :110-115
if (options.validate ?? true) assertStateInvariants(current); // :116-118
```

`endPhase` (`src/farmbench/engine/facade.ts`, :297-347) computes the flag **from the pre-tick clock**:

```ts
const validate = options.validate ??
  (run.validateAlways === true || run.state.clock.phase === 'night'); // :329-331
if (validate) { assertStateInvariants(run.state); assertDomainCapabilities(run.state); } // :332-335
...
runTick(run.state, resolvedSystems, { seed: run.seed }, resolvedExpected, { validate }); // :339-344
```

Because `runTick` advances the clock *first* and then runs the systems for the phase that just started, the tick that executes the Night systems is the one requested while the clock still says `evening` (`advancePhase` in `src/farmbench/engine/clock.ts`, :100-120). On that call `validate` is `false`. The next call, requested from `night`, runs the Morning systems and *does* pre-check the post-Night state at :333.

`advanceInteractivePhase` (`src/farmbench/runner/phase-advance.ts`, :229-271) makes the evening call advance twice (evening -> night -> morning), so the Night settlement output is followed by the pre-check in the same tool call; a bankrupt run is still pre-checked before `endPhase` returns it unchanged.

## What `assertSummaryInvariants` covers on the other three ticks

`assertSummaryInvariants` (`src/farmbench/engine/state/invariants.ts`, :243-273) checks only:

- `schemaVersion === 1`,
- `accountBalanceCents(ledger, 'cash') === finance.cashCents`,
- `finance.cashCents` is a safe integer,
- `clock.yearIndex`, `clock.ticks`, `finance.debtCents`, `finance.operatingLineCents` are safe non-negative integers.

It does not call `assertClock`, so `clock.day`/`clock.phase` consistency with `clock.ticks` is unchecked; it does not check notices, work orders, fields, herds, inventory, leases, insurance, market, grid quality, or any of the delegated domain validators.

## What works

- There is exactly one tick choke point (`runTick`), and the only production caller is `endPhase` (`src/farmbench/engine/facade.ts`, :340): grep finds no other `runTick(` call in `src/farmbench`.
- The exact system-set contract is enforced before any system runs (`assertSameSystemSet`, `validateSystemOrder`, :90-93, :127-162), so a run cannot silently drop or reorder physics.
- The Night settlement output is hub-validated on the immediately following advance (the pre-check at facade :333). Even a bankrupt post-Night state is pre-checked, because the bankruptcy short-circuit at :336 comes after the check.
- Every tool commit during the day is separately hub-checked (stage 2), so between two ticks any state the agent acts on has passed the hub at its last commit.
- The cheap tier always runs, so cash/ledger drift and unsafe counters are rejected on the tick that introduced them.

## What is broken or missing for an AI agent

1. **Only one of four ticks per day runs the full hub (HUB-02).** For a 365-day season that is 365 of 1,460 ticks (25%). The other three rely on the four-counter summary. Any invariant outside that summary that a day-phase system corrupts survives until the next Night pre-check, the next tool commit, or a persisted read. `lat.md` documents the cadence honestly, but the prompt's lens is "every mutation boundary", and `lat.md/invariants.md` (:7) states the hub runs "after each validated tick" without saying that only the Night tick is validated.
2. **The `FARMBENCH_VALIDATE=always` mitigation does not reach the benchmark path (HUB-02).** `src/farmbench/settings.ts#loadSettings` (:212) sets `validateAlways` from the environment, but the only consumers are the Elysia session manager (`src/_elysia/app/src/sessions/manager.ts`, :1557 and :1730) and a redacted settings view (`src/_elysia/app/src/redact.ts`, :71). The season attempt calls `createRun` without `validateAlways` (`src/farmbench/season/attempt.ts`, :476-485), as does the CLI scored-run path (`src/farmbench/cli/commands/run.ts`, :124). So an operator cannot turn on every-tick validation for a season through the documented switch.
3. **The Night tick itself is not validated until the next call.** If the agent's tool call is the evening `end_phase`, the Night systems run inside it and the post-Night state is checked by the second half of the same call, so the lag is small. But in `snapshotMode: 'phase'` (the dashboard default, `src/_elysia/app/src/sessions/manager.ts`, :1371-1372 and :1512-1513; `openRunStore` default at `src/farmbench/persistence/run-store.ts`, :308), the evening->night commit writes the post-Night snapshot *before* the pre-check runs. The write is unvalidated (HUB-05); the read later validates it.
4. **A run that stops at Night may never re-check.** `endPhase` returns a bankrupt run after the pre-check, so bankruptcy is covered. But an attempt that ends during a day phase leaves the last day-tick state unvalidated until scoring (HUB-01).

## Fixes

- Decide validation from the phase that just ran, not the pre-tick phase: in `endPhase`, validate when `run.state.clock.phase === 'night'` **after** the tick (`runTick` could return the completed phase or accept a `validateCompletedPhase` option). That also removes the need for the second-call pre-check.
- Default `validateAlways` to true for benchmark attempts, or thread `settings.validateAlways` into `createRun` in `season/attempt.ts` and `cli/commands/run.ts` so the documented switch works.
- Keep the summary tier as an additional fast check, but add `assertClock(state)` to it so day/phase/tick disagreement fails on every tick.
- Reduce hub cost so every-tick validation is affordable: `assertStandingReloadRoundTrip` (called from the hub at `invariants.ts`, :195) serializes the whole state, parses it again and re-reads reputation; move that check to the persisted-read boundary where a reload actually happens (see stage 6).
