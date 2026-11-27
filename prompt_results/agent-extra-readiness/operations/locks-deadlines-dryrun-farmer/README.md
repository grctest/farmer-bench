# Locks-deadlines-dryrun farmer — readiness audit index

Scope: one narrow systems lens — **do phase locks, deadline visibility, and dry-run previews protect an agent playing a 365-day season through the public tool surface?** The audit adopts a profit-seeking `--seed 1` agent, triggers repeated tool failures to reach the three-strike lock, reads deadlines from observations, previews mutations with `dry_run`, and checks that previews leave live state untouched. It does **not** audit broad profitability, nutrient/market tech trees, home life, or succession, and no live model provider is invoked.

One Critical defect was confirmed: `rest_until_fit` is flagged dry-runnable but a `dry_run:true` call advances the live season by three days. The lock itself is functional (third identical failing call returns `LIMIT_REACHED` with `lockedUntilPhase`, clearing at the next phase), and the ordinary `withDryRun`/`invokeDryRun` path is non-mutating and faithful; the remaining findings are observability, schema-parity, and documentation gaps around those protections.

## Probe setup

Environment for every command below:

```sh
export PATH="/workspace/.tools:$PATH"                       # default bun is broken
export FARMBENCH_DATA_DIR=/tmp/opencode/probe-operations-10 # unique probe dir
```

`bun --version` → 1.4.4. `bun run farmbench smoke --seed 1` passed first (`phasesAdvanced: 4`, final clock `day 2 / morning / ticks 4`, state hash `e4f7b0d0…`), confirming repaired `node_modules`. All probes are provider-free. No probe failed to parse from an external edit: `dispatcher.ts` and `dry-run.ts` were unmodified during the window, and `registry.ts` (mtime 05:44) and `observe.ts` (15:46) predate the probe window, so no tree mirror was needed. Probe scripts are kept in [`probes/`](probes/) and import `src/` read-only; no `src/`, `tests/`, `lat.md/`, or code file was modified and nothing was committed. Raw outputs are under `/tmp/opencode/probe-operations-10/*.final.out`.

| Probe | Command | Observed result |
|---|---|---|
| Smoke | `bun run farmbench smoke --seed 1` | 4 phases → day 2 morning, ticks 4, hash `e4f7b0d0…` |
| No-op year | `bun run farmbench run --seed 1` | `steps: 1460`, `finalHash: 8a648f9901…`, `navCents: 19359296` |
| Orientation | `bun …/probes/probe-orientation.ts` | `get_observation` OK; 5 deadlines at opening (lease_rent, compliance_filing ×2, labour_filing, insurance_claim_cutoff); `lockFieldsInObservation: []`; 281/427 tools accept `dry_run` |
| Locks | `bun …/probes/probe-locks.ts` | `UNKNOWN_TOOL, UNKNOWN_TOOL, LIMIT_REACHED, LIMIT_REACHED`; `lockedUntilPhase: 'next phase'` (not a `Phase`); after clearing `failureCounts` with `lockedCalls` still populated the call is `UNKNOWN_TOOL`; phase advance clears both sets; locked `scout_field` still advertised |
| Dry run | `bun …/probes/probe-dryrun.ts` | `plant_field` preview `stateChanged:true`, `previewChanges:[finance,ledger,workOrders]`, live hash unchanged, no `dry_run` leaked; live call moved workOrders 0→1; `get_observation dry_run` → `VALIDATION_ERROR`; 18 accepted tools lack the schema key (6 closed hand-written); `pause_work_order dry_run` → `VALIDATION_ERROR` |
| Dry-run mutation | `bun …/probes/probe-dryrun-mutation.ts` | constructed owner injury; `rest_until_fit dry_run:true` → `OK`, **day 1/tick 0 → day 4/tick 12**, hash changed, no preview metadata — identical to the non-dry call |
| Full-year deadlines | `bun …/probes/probe-year.ts` | 10 samples over 1460 ticks: 8 with deadlines, 8 deadline kinds, 0 with a lock field; reflection samples return `PHASE_NOT_ALLOWED`; terminal clock `yearIndex 1 / day 1 / morning / ticks 1460`, hash `8a648f99…` |

## Stage documents

1. [Orientation](01-orientation.md) — do observations surface deadlines and active three-strike locks before the agent acts?
2. [Tool invocation](02-tool-invocation.md) — do blocked/locked calls return documented result codes?
3. [Lock metadata](03-lock-metadata.md) — does a locked tool report `lockedUntilPhase` so the agent knows when to retry?
4. [Dry-run support](04-dry-run-support.md) — does `toolAcceptsDryRun` gate which tools can be previewed?
5. [Dry-run wrapper](05-dry-run-wrapper.md) — does `withDryRun` guarantee no live-state mutation during a preview?
6. [Dry-run invoke](06-dry-run-invoke.md) — does `invokeDryRun` return a faithful preview without side effects?
7. [Observation rebuild](07-observation-rebuild.md) — does `buildObservation` reflect deadline/lock state after each call?
8. [Evidence and settlement](08-evidence-and-settlement.md) — does a fixed-seed 365-day year produce observable evidence the protections hold?

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `rest_until_fit` accepts `dry_run` but the dispatcher bypasses `withDryRun` and advances the live season 3 days (day 1→4, tick 0→12).
2. **High** — 6 hand-written closed schemas in dry-run domains omit `dry_run`, so `toolAcceptsDryRun` says yes while dispatch validation rejects the preview (`pause_work_order` probe).
3. **Medium** — three-strike locks are invisible to observation and locked tools stay advertised; `lockedUntilPhase` is the literal string `'next phase'`, and the `lockedCalls` set is never read.

## Documentation grounding

Design intent read: **all non-test `lat.md/*.md` files plus root `README.md`** (`plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**` excluded). Primary anchors:

- `lat.md/error-model.md#Tool result codes` — canonical code set and status mapping (no lock codes documented).
- `lat.md/tool-domains.md#Dry run` — `withDryRun`, `invokeDryRun`, `DRY_RUN_DOMAINS`, hand-written schema claim.
- `lat.md/tools.md#Observations` — deadlines on a 60-day horizon; "Phase-lock rejections report `lockedUntilPhase`".
- `lat.md/testing-readiness.md#Guard coverage` — "3-strike phase locks with `lockedUntilPhase`" listed as a holding guard.
- `lat.md/simulation.md#Phase clock`, `#Absolute day and horizons`; `lat.md/runner-internals.md#Guards, limits, and validation`.
- `lat.md/core-primitives.md#Calendar`, `#Numerics, errors, and fallbacks`; `lat.md/design-decisions.md#Immutable state`, `#Hash order`.
- `lat.md/agent-readiness.md#Post-v2 remediation pass` — "`dry_run` gating" recorded as closed.
- `lat.md/tool-catalog.md#Observation and memory`, `#Money and risk`; `lat.md/tool-plumbing.md#System tool groups`.
- `README.md` — public tool surface, no-op vs scripted drivers, provider-free runs.
