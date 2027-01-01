# Prompt: The schema-version migration gate farmer

Audit report for `prompts/extra-prompts/integrity/11-schema-version-migration-gate-farmer.md`.
Re-derived from current source and fixed-seed runtime probes on 2026-12-29.

## Post-implementation verdict (2026-12-31)

**Pass** — every schema-version-gate finding in
[findings-and-fixes.md](findings-and-fixes.md) is implemented and verified:

- The agent-facing read-only `get_commit_integrity` tool now reports
  `schemaVersion`, `latestSchemaVersion` and `schemaCurrent` (F-03).
- Snapshot row reads/writes and `commitPhaseImpl` re-check the schema version
  per call instead of relying only on the open-time gate (F-04).
- `latestSchemaVersion()` is the single supported-ceiling helper used by the
  store assertions, `expectedSchemaVersion()` and the agent tool (F-06).
- Both persistence docs already describe the v1..v12 ceiling, including v11
  decision-trace deltas and v12 `phase_journal` (F-01 verified).
- The shipped v1/v2/v4 migration test fixture now carries its ledger/event rows
  and v4 transcript table, and is green (F-02).
- Open-time gates remain effective: future schema versions are rejected before
  any pragma mutates the file and forward-only migrations run to v12 before any
  snapshot read or commit.

Two pre-existing `run-store.test.ts` failures unrelated to schema gating remain
(F-05: opening-retention NAV mismatch and process-kill stdout assertion); they
are outside this prompt's scope and unmodified. The original audit verdict and
evidence below are preserved.

## Verdict

**Pass with findings** — unsupported schema versions are rejected and forward-only
migrations run to the latest version before any snapshot read or commit is
observably reachable.

- All gates exercised at runtime: a legacy v4 store migrates to v11 on open,
  a schema-999 store is rejected before any pragma mutates the file (both
  writable and read-only), a read-only legacy store is refused, and a persisted
  state with `schemaVersion: 2` is rejected on snapshot read.
- One shipped migration test is red (`run-store.test.ts` v4 fixture omits
  ledger/event rows), and the `lat.md` docs still describe the latest schema as
  v10 while `MIGRATIONS` ships v11.
- The AI agent tool surface does not expose the store schema version; only the
  operator dashboard integrity view and the run-store API do.

## Evidence summary

| Check | Result |
|---|---|
| Legacy v4 store → v11 migration before read | runtime-probed pass |
| Future schema (999) rejection, file untouched | runtime-probed pass |
| Read-only legacy store refusal | runtime-probed pass |
| State `schemaVersion !== 1` rejected on read | runtime-probed pass |
| v5 watermark gate `/` legacy row bypass | runtime-probed pass (no bypass) |
| Phase commit on migrated legacy store | runtime-probed pass |
| Fixed-seed (`--seed 1`) dispatcher loop | runtime-probed pass (8 phases) |
| Migration tests `migration-verification.test.ts` | 15/15 pass |
| `run-store.test.ts` migration suite | 3 failures (1 migration fixture, 2 unrelated) |
| `lat.md` latest-version statement | stale (says v10, ships v11) |

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-version-read.md](02-version-read.md)
- [03-legacy-store-probe.md](03-legacy-store-probe.md)
- [04-future-store-probe.md](04-future-store-probe.md)
- [05-watermark-gate.md](05-watermark-gate.md)
- [06-snapshot-read.md](06-snapshot-read.md)
- [07-commit-gate.md](07-commit-gate.md)
- [08-evidence-settlement.md](08-evidence-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Evidence classes used: `source-verified` for the caller chains and contract
  anchors, `runtime-probed` for the fixed-seed probes recorded in
  [verification.md](verification.md).
- Full 365-day live dispatcher years are impractical in this environment
  (~10 s+ per simulated day). Year-scale evidence relies on the committed
  seed-1 reference artifact plus source verification; the limitation is
  recorded in [verification.md](verification.md).

