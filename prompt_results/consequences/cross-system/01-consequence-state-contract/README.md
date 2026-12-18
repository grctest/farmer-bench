# Consequence audit 01 — consequence state contract

## Scope

Whether a farm failure is represented by persisted, stamped, replay-stable state rather than a transient flag, notice or advisory projection. Contract surfaces audited: cause identity, severity, progression, spread, persistence, recovery, valuation/refusal, settlement, observability and integrity/replay. The audit is cross-system: individual enterprises appear only as coupling paths.

## Run identity

| Knob | Value |
|---|---|
| Seed | `1` (seeds `2`/`3` reasoned from source, not executed) |
| Ruleset | `realism_v1` (the only ruleset; `resolveRunConfig` forces it) |
| Opening scenario | `standard` (canonical opening) |
| Observability / detail | `full`; livestock detail `herd` per the audit default (engine default resolves `individual` — see caveat) |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 days for carryover claims |

## Evidence classes

- **source-verified** — read directly in `src/farmbench/**` in this session.
- **committed-artifact** — stated by committed `lat.md/`, `README.md` or `CHANGELOG.md` and not contradicted by source read here.
- **runtime-probed** — none. Runtime was not re-probed; no probe was authorized.
- **historical** — prior `prompt_results/` audits, used only as leads.

No claim in this report is runtime-probed. Every gate verdict is source-derived.

## Overall verdict: Partially functional

The persisted-state spine is real and enforced: state is immutable-spread with canonical JSON hashing (`src/farmbench/core/canonical.ts#canonicalHash`), snapshots are deduplicated on `(run_id, tick, state_hash)` and re-verified on read (`src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`, `#parseSnapshotRow`), the invariant hub runs on Night close and on every snapshot read (`src/farmbench/engine/state/invariants.ts#assertStateInvariants`), and every tool result passes the hub plus the catalog-reference ban before commit (`src/farmbench/runner/dispatcher.ts#invokeToolCore`). Cause-bearing records carry absolute year/day stamps (`HealthEpisodeState.startedYearIndex`, `NoticeState.yearIndex`, `WorkOrderState.pausedYearIndex`).

The contract is not complete: one High, three Medium and three Low gaps remain where a persisted consequence is either not carried to the entity that inherits it, cleared by evidence not bound to it, or not applied by settlement.

## Technical-support result

**Sound.** The hash/persistence/invariant/dispatcher chain fails closed at every sampled boundary: a handler cannot commit unbalanced ledger, catalog aliasing, unsafe integers or malformed seams; a snapshot cannot load with a mismatched digest; a replay of the same seed is addressed by `(seed, stream, day, phase, index)`. No sampled path produces a harness fault.

## Economic result

**Partially sound.** Consequences are priced and NAV-visible, but:
- a material-vector sale block can be shed by herd replacement after the 14-day marker window, and open episodes have no clearance writer (F-01-02, High);
- a colony residue flag can be cleared from an unrelated honey lot's stale passing test (F-01-05, Medium);
- same-tick treatments collide on one id, so precision history is replaced (F-01-06, Medium);
- deep-compaction carryover is disclosed as a settlement input but never written into state, so NAV prices the undecayed value (F-01-01, Medium).

## Coverage caveats

- Source-only audit across a large engine: a claim is made only for the symbols cited. No runtime success is claimed.
- No inventory lot-split writer exists in current source, so the "cause survives lot split" clause is reported as a coverage gap, not as passing.
- The engine's `resolveLivestockDetail` defaults to `individual`; the audit records `herd` as the prompt default but all claims here are detail-independent state-contract claims.
- `prompt_results/` prior reports are historical; they were re-checked against current source, never trusted.
