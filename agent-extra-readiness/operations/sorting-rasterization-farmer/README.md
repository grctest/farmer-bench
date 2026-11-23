# Sorting-rasterization farmer — readiness audit index

Scope: one narrow systems lens — **do deterministic order sorting, preemption and the two coverage-mask caps work end-to-end through the public tool surface and the 365-day season?** The audit adopts a `--seed 1` persona, drives the exported scheduler symbols directly with an `onNote` sink, varies `cellM` independently of worked area, and traces every helper to a live caller. It does not audit farm profitability, enterprise tech trees, succession, or the wider tool catalog.

## Probe setup

All observed results below were produced by actually running the repository through `bun` (the workspace default `bun` is broken; every command prefixed `export PATH="/workspace/.tools:$PATH"`, which reports Bun 1.4.4). The unique probe data directory was `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-operations-05`. No live model provider was invoked. No `src/`, `tests/`, `lat.md/` or code file was modified; findings are prose only. The probe script lives at `.audit-probe-work/op05-sorting-rasterization-probe.ts` and its full stdout at `/tmp/opencode/probe-operations-05/probe-output.txt` (30 lines). No external tree edits were observed during the run, so no mirror was needed.

Probes actually executed:

| Probe | Command | Observed |
|---|---|---|
| Environment / plumbing | `bun run farmbench smoke --seed 1` | `smoke_completed`, `phasesAdvanced: 4`, `finalClock {day:2,phase:morning,ticks:4}`, hash `e4f7b0d0…` |
| Fixed-seed season | `bun run farmbench run --seed 1` | `steps: 1460`, `finalHash: 8a648f99…`, `navCents: 19359296` (no-op driver) |
| Opening geometry | probe §A in `op05-sorting-rasterization-probe.ts` (`createRun {seed:'1'}`) | `A_OPENING_FIELDS acres=[40]`; at `cellM=1` grid cells `162409` → `coverageGridForOrder` **NULL**; `cellM=5` → 6561 grid; `cellM=10` → 1681 grid |
| Sort (equal / due / mixed) | probe §B | `B_SORT_EQUAL [C-EARLIERTICK, A-EARLYID, B-LATEID]`; `B_SORT_DUE_VS_TICK` puts createdTick 9/dueDay 10 ahead of createdTick 1/dueDay 300; `B_SORT_MIXED` = priority-desc, enterprise round-robin |
| Preemption + recovery | probe §C, §J | preempted `LOW` → `paused_operator`, machine/operator `null`, `stale:true`; `resume`/`activate`/`reserve` all throw; tool `activate_work_order` → `VALIDATION_ERROR reason="cannot resume a work order without a machine"` |
| Rasterization at 1/5/10 m | probe §D | half-progress mask fractions `0.503 / 0.517 / 0.533`, full `1.000/1.000/1.000`; single prefix run each; recompute not append |
| Run cap (512) | probe §E | crafted 100-zone staircase produced `2574` runs; `onNote` received `[work-orders] mask cap exceeded; falling back to permille bands: RUNCAP (2574 runs over cap)`; `doneRuns` became 100 permille bands; `progressPct` unchanged at `74.990` |
| Cell cap (100000) | probe §F | `cellM=1`: grid NULL, `161874` cells, note `(161874 cells over cap)`; `cellM=5/10`: grid present, no note; silent-null band at `acres=24.675` → grid NULL, `cells=99856 ≤ cap`, `notes=[]` |
| Invariants | probe §G | sorted runs OK; overlap → `THROW coverage runs must be sorted and non-overlapping`; `r0=999999` → **OK (no row bound)**; `c1=100001` → THROW |
| Observability | probe §H, §I | 427 tools, none coverage/mask/fallback-specific; observation work-order keys exclude `doneRuns`, `cellM`, any fallback note |

## Stage documents

1. [Orientation](01-orientation.md) — what an agent can see about queued orders, priorities, `cellM` and zone progress before a scheduling pass.
2. [Sort](02-sort.md) — `sortWorkOrders` determinism, tie-break and enterprise interleaving, plus dispatch selection.
3. [Preemption](03-preemption.md) — `preemptForHigherPriority` pause/release/stale and the recovery dead end.
4. [Rasterization](04-rasterization.md) — `rasterizeOrderCoverage` at `cellM` 1/5/10 and the worked-prefix guarantee.
5. [Run cap](05-run-cap.md) — the 512-run fallback, the `onNote` note and permille-band switch.
6. [Cell cap](06-cell-cap.md) — the 100000-cell boundary, silent `coverageGridForOrder` null, and the `cellM=1` case.
7. [Invariants](07-invariants.md) — `assertCoverageInvariants` on sorted, overlapping and out-of-range runs.
8. [Evidence and settlement](08-evidence-and-settlement.md) — what the probes show reaches real work-order state vs. what is cosmetic.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `preemptForHigherPriority` marks the displaced order `paused_operator` with no machine; every resume path (exported transitions and `activate_work_order`) rejects it, so preemption silently kills the lower-priority order.
2. **High** — both production `advanceWorkOrder` callers omit `onNote`, so `WORK_ORDER_MASK_FALLBACK_NOTE` is never emitted in a real season; the cap fallback is advisory-only.
3. **High** — on the default 40-acre opening field, `cellM = 1` alone exceeds the 100000-cell cap (162409 cells), silently downgrading the agent's chosen fine mask to permille bands.

## Documentation grounding

Design intent read: every non-test `lat.md/*.md` file plus root `README.md` (per section 1 of the prompt); `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were not read. Primary anchors: `lat.md/scheduler.md#Work orders`, `lat.md/scheduler.md#Coverage and zones`, `lat.md/scheduler.md#Coverage encoding and zone commits`, `lat.md/scheduler.md#Scheduling loop`, `lat.md/spatial-internals.md#Cell addressing and hashing`, `lat.md/spatial-internals.md#Coverage masks`, `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Work-order tools`, `lat.md/simulation.md#Tick ordering`, `lat.md/invariants.md#Invariant hub`, `lat.md/api-barrels.md#Engine facets`.
