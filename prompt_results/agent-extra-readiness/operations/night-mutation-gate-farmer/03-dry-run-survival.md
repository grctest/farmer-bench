# 03 — Dry-run survival

## Scope

Does `invokeDryRun` / `dry_run: true` still produce a preview without mutating
during Night?

## Contract

- `lat.md/tool-domains.md#Dry run`: `withDryRun` / `withDryRunEntries` wrap
  eleven domains (`DRY_RUN_DOMAINS`); `invokeDryRun` deep-clones state and args,
  runs the real handler against the clone and returns the *original* state plus
  a `DryRunPreview` (`previewDigest`, `previewChanges`, `stateChanged`). The
  `observe` domain is excluded and rejects `dry_run` with `VALIDATION_ERROR`.
- `lat.md/simulation.md#Phase clock`: "a resumed or forced night session rejects
  mutations with `PHASE_NOT_ALLOWED` while read-only reads, `dry_run` previews
  (which run on cloned state), and phase-advance tools remain callable."

## Source trace

1. `src/farmbench/tools/registry.ts#DRY_RUN_DOMAINS` has the 11 documented
   domains (`machinery`, `labor`, `markets`, `finance`, `leases`, `field_work`,
   `livestock`, `apiary`, `storage`, `operations`, `scheduler`).
2. `src/farmbench/tools/registry.ts:887` wraps those entries with
   `withDryRunEntries`.
3. `src/farmbench/tools/dry-run.ts#withDryRun` intercepts `dry_run === true` and
   calls `invokeDryRun`, which `structuredClone`s state and args.
4. **But the dispatcher's night gate runs before any handler**:
   `src/farmbench/runner/dispatcher.ts:1234` sets
   `rejectionRead = isReadOnlyTool(tool)`, and the gate at ~1280-1300 rejects
   everything where `!rejectionRead` — there is no `dry_run` exemption.

## Runtime evidence (seed 1)

Surface probe (`probes/probe-night-gate-surface.seed1.out`), Night clock:

| Call | Code | State changed |
|---|---|---|
| `plant_field` + `dry_run: true` | `PHASE_NOT_ALLOWED` — `{"reason":"night is non-interactive; commit actions before end_phase"}` | no |
| `apply_manure` + `dry_run: true` | `PHASE_NOT_ALLOWED` — same reason | no |
| `buy_machine` + `dry_run: true` | `PHASE_NOT_ALLOWED` — `{"declaredPhase":"M/A/E","enablingTool":"advance_one_day"}` | no |
| `get_field_status` + `dry_run: true` | `VALIDATION_ERROR` — `/dry_run: dry_run is not supported for this tool` | no |

The sweep shows 0 dry-run-capable tools are read-only (`DRY_RUN_DOMAINS` and
`observe` are disjoint), so **no `dry_run` preview can ever run at Night**: a
read-only tool rejects the flag, and a dry-run-capable tool is a mutation that
the night gate refuses before the wrapper is reached.

Existing test confirms the code's intent:
`tests/unit/agent-readiness-wave-h.test.ts:229-246` ("unsupported dry_run is
rejected and night previews are gated") asserts `PHASE_NOT_ALLOWED` for
`buy_machine` with `dry_run: true` at Night.

## `invokeDryRun` as a public helper

`invokeDryRun` is exported from `src/farmbench/public/ops-tools.ts` and calls
`tool.invoke(previewState, previewArgs)` directly, bypassing
`invokeToolCore` — and therefore the night gate. That is safe for live state
because it returns the original `state` reference and only exposes a digest of
the clone; it does not give the agent a mutating path. No live-state leak was
observed.

## What is broken

- The documented guarantee that dry-run previews remain callable at Night is
  **false**. `lat.md/simulation.md#Phase clock` promises it; the code and the
  wave-h test deny it. Either the docs are wrong or the gate is missing an
  `asRecord(args)['dry_run'] === true && toolAcceptsDryRun(name)` exemption.

## Verdict

**Broken vs. documented contract; safe (no mutation).** Finding F2.
