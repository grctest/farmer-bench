# Wet-traffic compaction — agent-readiness audit (re-run)

**Lens:** wheel traffic on wet soil permanently adds compaction that degrades infiltration,
trafficability and yield until relief is earned. The question is whether compaction is a
dynamic physical consequence of field operations, not a static soil-class attribute shown
for decoration.

**Persona:** an AI agent playing one fixed-seed 365-day season through the public tool
surface, restricted to field-crop operations where the wet-window decision is the edge.
No live model provider was invoked and no dispatcher/runtime probe was re-run in this pass.

**Verdict: READY-WITH-GAPS.** The suspected dead compaction helper and divergent
yield-factor reader are **resolved in current source**: `compactionAfterPass` /
`compactionUplift` are live at both the till and plant writers, the persisted
`field.compaction` is what harvest settlement and the grid infiltration kernel read, and
stamped implement weight reaches the charge. What remains are calibration, reachability,
completeness and evidence gaps: the wet response is a cliff above the trafficability gate,
the charge is whole-field/at completion, annual freeze-thaw relief is advisory-only, and
no paired wet-vs-dry traffic counterfactual lens prices the decision.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `get_field_status` exposes compaction, WFPS, water, trafficability and reason before booking. |
| 2 | Wet-window decision | [02-wet-window-decision.md](02-wet-window-decision.md) | Trafficability pauses a heavy order; `trafficOverride` forces it with priced mud fuel/wear — but the wet-compaction cliff sits above the trafficability gate and is rarely reached on shipped seeds. |
| 3 | Compaction debit | [03-compaction-debit.md](03-compaction-debit.md) | Wet base + weight/pressure uplift persist on `field.compaction` at both till and plant; whole-field and at completion. |
| 4 | Relief | [04-relief.md](04-relief.md) | Tillage retention and deep ripping are live; rooting relief is live in grading; annual freeze-thaw carry is advisory-only. |
| 5 | Consequence | [05-consequence.md](05-consequence.md) | One persisted value reaches `compactionYieldFactor` and the grid infiltration kernel; yield floor saturates earlier than the infiltration curve. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact
file/symbol fixes, including the "Resolved since prior audit" subsection.

## Evidence labels

- **source-verified** — read in this checkout (`src/...` cited with symbol and line).
- **doc-stated** — asserted in a non-test `lat.md` doc (cited by section).
- **historical** — CHANGELOG / `lat.md` record of a past change.
- **not-re-probed** — runtime behaviour was not re-executed in this pass (no fixed-seed
  dispatcher probe, no tests); conclusions rest on static file/symbol evidence.

## Scope

Grounding docs: `lat.md/crops.md#Soil`, `#Yield and harvest`, `#Tillage strategy and field
plans`; `lat.md/weather.md#Daily weather`, `#Work windows`; `lat.md/spatial-internals.md`;
`lat.md/crop-operations.md`; plus supporting `environmental-systems.md`, `simulation.md`,
`scheduler.md`, `machinery-labor.md`, `scoring.md`, `enterprise-economics.md`,
`spatial-realism.md`, `state-seams.md`, `invariants.md` and root `README.md`. Per the
prompt, `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded.
Farmer home life, succession and unrelated tech trees are out of scope. No constants were
changed; unobservable seams are reported as findings.
