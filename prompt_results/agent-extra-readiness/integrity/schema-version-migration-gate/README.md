# Schema-version migration gate farmer — agent-readiness audit

**Lens:** unsupported schema versions are rejected and forward-only migrations run before any snapshot read or commit.

**Persona:** an AI agent playing a full 365-day season through tool calls, then probing a legacy store and a future-version store with the `run-store` harness.

**Verdict: READY-WITH-GAPS.** The store boundary is sound: `openRunStore` rejects a newer schema before any file-mutating pragma, migrates a legacy store forward in per-version transactions before returning a handle, and refuses to open a legacy store read-only. Every phase commit of a new season goes through that migrated handle. The gaps are inside the opened store and around its edges: a NULL `state_hash` is accepted as "legacy" at any version, which bypasses the v5 hash guarantee; the only schema-version readout cannot report a non-current store; there is no CLI path to migrate an existing run; and several version-carrying constants are advisory or unverified.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | No agent-facing version readout; the dashboard badge is always 10/10. |
| 2 | Version read | [02-version-read.md](02-version-read.md) | `readSchemaVersion` is the live `PRAGMA user_version`, but no snapshot read consults it. |
| 3 | Legacy-store probe | [03-legacy-store-probe.md](03-legacy-store-probe.md) | Writable open migrates v1..v10 before any read; read-only refuses; no CLI migrate command. |
| 4 | Future-store probe | [04-future-store-probe.md](04-future-store-probe.md) | Rejected on both paths, before WAL, with the file left byte-identical. |
| 5 | Watermark gate | [05-watermark-gate.md](05-watermark-gate.md) | `>= 5`/`>= 10` gates work, but a NULL `state_hash` row bypasses the v5 check. |
| 6 | Snapshot read | [06-snapshot-read.md](06-snapshot-read.md) | All production reads are transitively gated; metadata columns are unhashed. |
| 7 | Commit gate | [07-commit-gate.md](07-commit-gate.md) | Legacy/future stores block commits; the commit primitive itself does not validate state. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Migration-before-read holds by construction; no committed persistence probe. |

Findings and fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Findings at a glance

**Critical 0 · High 1 · Medium 5 · Low 5**

| ID | Severity | Title |
|---|---|---|
| FB-SV-01 | High | NULL `state_hash` accepted as legacy at any version; v5 hash gate bypassable on every snapshot read |
| FB-SV-02 | Medium | Only schema-version readout is unreachable for non-current stores; always reports 10/10 |
| FB-SV-03 | Medium | No CLI migration path; `withSingleRun`'s writable branch has zero callers; legacy runs hidden from recovery |
| FB-SV-04 | Medium | `version.ts#SCHEMA_VERSION` (1) is a published constant with no live caller, documented as the migration gate |
| FB-SV-05 | Medium | Append watermarks trusted without reconciling against persisted ledger/event rows |
| FB-SV-06 | Medium | Snapshot metadata columns are unverified side data not covered by `state_hash` |
| FB-SV-07 | Low | `parsePersistedState` strict mode has no caller |
| FB-SV-08 | Low | Migration v3 persists normalized rows from unvalidated snapshots; v5 validates later |
| FB-SV-09 | Low | Version gate trusts `user_version` without range or shape validation |
| FB-SV-10 | Low | Commit path does not assert state invariants or `schemaVersion`, unlike read paths |
| FB-SV-11 | Low | Test gaps: null-hash bypass, commit after legacy migration, future-store read/commit attempt |

## Evidence labels

- **source-verified** — read in this checkout (source, exact line cited).
- **committed-artifact** — a committed JSON/MD artifact or test source cited for what it contains.
- **runtime-probed** — executed during this audit: **none**. Per the operator brief, no tests, benchmarks or season simulations were run; the prompt's fixed-seed probe is replaced by the static caller chain and committed reference-year artifact (allowed by the prompt's "either form of evidence").

## Reading scope

Design docs read in full: `lat.md/persistence-formats.md`, `persistence.md`, `invariants.md`, `state-model.md`, `simulation.md`, `architecture.md`, `core-primitives.md`, `cli-and-operations.md`, `testing.md`, `design-decisions.md`, `provenance-integrity.md`, `public-api.md`, plus the root `README.md`. All other non-test `lat.md` docs were swept with repo-wide greps for `schema`, `migration`, `user_version`, `watermark` and `snapshot` so every documented claim about this lens is accounted for. The `plans/`, `deferred/`, `tests/` and `.cache/` doc trees were not read, as the prompt requires.

## Deliverable inventory

```
README.md                 this index
01-orientation.md         stage 1
02-version-read.md        stage 2
03-legacy-store-probe.md  stage 3
04-future-store-probe.md  stage 4
05-watermark-gate.md      stage 5
06-snapshot-read.md       stage 6
07-commit-gate.md         stage 7
08-evidence-settlement.md stage 8
findings-and-fixes.md     severity-ranked findings with exact fixes
```
