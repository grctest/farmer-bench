# 01 — Hub gate and attribution

## What the docs require

- `lat.md/simulation.md` (`Farm state and invariants`) says
  `assertStateInvariants` is the single fail-fast gate, reached from
  `facade.endPhase` on the night close (or when `validateAlways` is set) and
  on snapshot reads, with the clock reconstructed from `clock.ticks`.
- `lat.md/invariants.md` (`Invariant hub`) says the hub composes per-domain
  checks in a fixed order and every failure should attribute to exactly one
  subsystem; `stateInvariantVerdicts` publishes per-domain verdicts.
- `lat.md/error-model.md` (`Validation boundaries`) says persisted reads must
  fail with typed `PersistedDataError` codes, never partial state.

## Guards inspected

| Guard | Source | Behaviour |
|---|---|---|
| `assertStateInvariants` | `src/farmbench/engine/state/invariants.ts:256` | Runs the 85-entry `STATE_INVARIANT_DOMAINS` table in order (schema → clock → uniqueness → non-negative → finance → … → coverage). |
| `stateInvariantVerdicts` | `src/farmbench/engine/state/invariants.ts:264` | Runs each domain in isolation and returns `{domain, ok, error}`. |
| `assertSummaryInvariants` | `src/farmbench/engine/state/invariants.ts:282` | Cheap every-tick tier: schema version, ledger cash == finance cash, cash safe integer, non-negative safe clock/debt/operating-line counters. |
| `runTick` | `src/farmbench/engine/tick.ts:83` | Always calls `assertSummaryInvariants`; calls the full hub only when `options.validate ?? true` is true. |
| `endPhase` | `src/farmbench/engine/facade.ts:300` | Resolves `validate` to `validateAlways || clock.phase === 'night'` (line 333), then calls `assertStateInvariants` and `assertDomainCapabilities` before advancing. |
| `parseSnapshotRow` | `src/farmbench/persistence/snapshot-storage.ts:356` | Recomputes the canonical state hash, calls `assertStateInvariants`, and wraps any failure as `PersistedDataError('INVALID_PERSISTED_DATA')`. |

## Runtime probes (`runtime-probed`)

Fixed-start state from `buildStartingState(loadCatalogBundle())`; no seed is
needed for direct invariant calls. Dispatcher probes used seed `1`.

| Probe | Guard fired | Returned code / error | Verdict |
|---|---|---|---|
| Starting state verdicts | `stateInvariantVerdicts` | 85 domains, 0 failures | pass |
| `schemaVersion = 2` | `schema` entry | `TypeError: state schemaVersion must be 1` | rejected |
| `clock.ticks = -1` | `clock` entry | `TypeError: state clock is invalid` | rejected |
| `finance.cashCents = ledger cash + 1` | `ledger` entry | `TypeError: ledger cash must equal the finance cash balance` | rejected |
| `schemaVersion = 2` **and** `clock.ticks = -1` | hub fail-fast order | first error `state schemaVersion must be 1`; verdicts report `['schema', 'clock']` | attributed |
| Tick with `validate: false` and an invalid operation | summary tier only | returns the advanced tick with `operation: "nonsense"` | **not caught** |
| Same tick with `validate: true` | `work orders` entry | `TypeError: work order WO-BAD has an invalid operation` | rejected |
| `endPhase` with invalid operation, default options | night-close cadence | throws on 4th call (`phaseBefore: "night"`); the first 3 transitions carry the corrupt order | **cadence gap** |
| `parseSnapshotRow` on valid-hash state with `schemaVersion = 2` | persisted boundary | `PersistedDataError`, code `INVALID_PERSISTED_DATA`, message `state schemaVersion must be 1` | rejected |
| `assertSummaryInvariants` with cash drift | summary tier | `TypeError: ledger cash must equal the finance cash balance` | rejected |
| `assertSummaryInvariants` with `finance.debtCents = -1` | summary tier | `TypeError: state contains a negative or unsafe quantity: finance.debtCents=-1` | rejected |

## Observations

1. **Single-subsystem attribution works via `stateInvariantVerdicts`.** The
   two-corruption probe shows the hub stops at the first failure (schema) as
   designed, while `stateInvariantVerdicts` reports both failing domains.
2. **Direct hub errors are not domain-tagged.** `assertStateInvariants`
   rethrows the raw error message (`state clock is invalid`, `ledger does not
   balance`, etc.). Some messages imply their domain; generic ones such as
   `value must be a safe integer` or a work-order message do not. Consumers
   that need the domain must call `stateInvariantVerdicts` or map by message.
3. **The full hub does not run on every tick on the facade path.** The cheap
   summary tier runs every tick; the full hub runs only at night close or
   `validateAlways: true`. This is documented in `lat.md/simulation.md`, but
   it contradicts the probe prompt's "runs on every tick" wording. The
   concrete consequence is that an invalid work-order operation survives
   morning → afternoon → evening and is only rejected on the night transition.
4. **Snapshot reads are guarded correctly.** Hash tampering fails first with
   `STATE_HASH_MISMATCH`; a valid-hash but invariant-invalid snapshot fails
   with `INVALID_PERSISTED_DATA`, preserving the inner message.

## Evidence

- `runtime-probed`: all rows in the table above.
- `source-verified`: `invariants.ts:129-312`, `tick.ts:83-125`,
  `facade.ts:300-345`, `snapshot-storage.ts:356-379`.
- `doc-verified`: `lat.md/simulation.md`, `lat.md/invariants.md`,
  `lat.md/error-model.md`.

## Post-implementation resolution

- `assertStateInvariants` now prefixes every failure with `[<domain>]` (F5).
- `assertSummaryInvariants` now validates work-order status, operation and
  `progressPct`, so an invalid operation fails the first day-phase tick (F4);
  the night-close cadence for the full hub is unchanged and still documented in
  `lat.md/simulation.md`.
