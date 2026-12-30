# 07 — Settlement

## Scope

Do cash, NAV and outcomes match across fidelity levels for the same seed and
actions?

## Runtime evidence (seed 1)

`probes/probe-04-settlement.seed1.ts`
(`probe-04-settlement.seed1.out`) ran the one-day `noop_loop` lifecycle driver
through the public dispatcher at all four levels:

| Level | Outcome | Ticks | `finalHash` | `navCents` | `cashCents` | `openingNavCents` |
|---|---|---|---|---|---|---|
| `full` | completed | 4 | `23f7d9e4…` | 22,053,421 | 9,859,347 | 22,178,500 |
| `noisy` | completed | 4 | `23f7d9e4…` | 22,053,421 | 9,859,347 | 22,178,500 |
| `delayed` | completed | 4 | `23f7d9e4…` | 22,053,421 | 9,859,347 | 22,178,500 |
| `missing` | completed | 4 | `23f7d9e4…` | 22,053,421 | 9,859,347 | 22,178,500 |

The driver result's provenance label (`observabilityLevel`) correctly
reports the requested level, and `runConfigObservability` reports the same.
The settlement values themselves are identical.

The round-trip probe (`probe-03`) independently confirms that a different
action sequence (seed order plus one simulated day) also converges on one
state hash and NAV across levels.

## What works

- Cash, NAV, terminal hash and outcome are fidelity-invariant for the same
  seed and actions over a one-day window.
- The settlement pipeline does not consult the fidelity level: the only
  references in `engine/` to `observability` are config resolution/validation
  and reporting (`src/farmbench/engine/run-config.ts`,
  `src/farmbench/engine/state/invariants-advanced-systems.ts`).

## What is broken or missing

- **Full-year settlement parity was not directly executed** because a
  365-day dispatcher run costs roughly 10 s+/day in this environment. The
  committed seed-1 reference (`docs/reference/scripted-year-baseline.json`) is
  full fidelity only.
- **Provenance/resume loses the fidelity label** after a JSON round trip
  (M2); if a run is resumed with a different level than it started with, its
  settlement can remain equal but its reported fidelity provenance can be
  wrong (`full`).
- Fidelity is part of the result-board identity (`runner/results.ts` /
  `runner/rankability.ts`): identical settlements at different levels are
  put on different boards by design. That is a comparability decision, not a
  settlement leak.

## Fix

- No settlement fix is required for the view-only guarantee.
- Persist the fidelity level across resume (M2) so a resumed run cannot
  change its declared fidelity.
- When a longer reference run is affordable, rerun one seed at all four
  levels and assert identical `finalHash`/NAV/cash; record it in the
  reference artifact.

## Evidence / status

- Probes: `probes/probe-04-settlement.seed1.out`,
  `probes/probe-03-round-trip.seed1.out`.
- **Status: PASS (one-day runtime probe) + source-verified for the rest of the
  year; full 365-day runtime parity unverified.**
