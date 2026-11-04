# ADR 0001: Deterministic engine and counter-based RNG

## Status
Accepted

## Context
FarmBench must produce reproducible runs for benchmarking. Agent decisions and
scoring depend on a deterministic simulation core.

## Decision
- State mutations only via effects through `effects.apply()`.
- RNG is counter-based and stateless: `u = H(seed, stream, day, phase, index)`.
- Canonical JSON encoding with sorted keys for hashing and persistence.
- Tick order frozen in 24 §2.2.

## Consequences
- Replay and golden tests are stable across processes.
- New systems must not alter existing RNG streams.
