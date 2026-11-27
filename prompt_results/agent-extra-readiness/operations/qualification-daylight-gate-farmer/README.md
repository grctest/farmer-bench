# Qualification-daylight-gate farmer — readiness audit index

Scope: one narrow systems lens — **only qualified, non-fatigued operators inside daylight bind work orders**, and the next eligible order is not skipped. The audit adopts a fixed-seed (`--seed 1`) agent playing a 365-day season through the public tool surface. It does not audit home life, succession, nutrient/market/livestock tech trees, or general profitability.

## Evidence conventions

- **[source-verified]** = exact file/symbol and a live caller chain traced in the current tree.
- **[runtime-probed]** = command/probe actually run in this audit; outputs are in `/tmp/opencode/fb020-probes/` (outside the deliverable folders). No live model provider was invoked. Bun 1.4.5 was used via `/workspace/.bun/bin/bun`; `FARMBENCH_DATA_DIR=/tmp/opencode/fb020-data`.
- Claims from the pre-existing audit files in this folder were treated as hypotheses only; every claim below was re-verified against current source and, where possible, a fresh probe.

## Probes actually run

| Probe | Command / script | Observed |
|---|---|---|
| Fixed-seed standard year | `bun run farmbench run --seed 1` | 1460 steps, `navCents: 12083605`, hash `26d5020f7abf…` |
| Qualification gate | `bun /tmp/opencode/fb020-probes/state2.ts` (built from shipped catalog) | rested hand with `machine_operator` specialty → `till` allowed; fatigue 90/95 → denied; spray without both certs → denied; with both certs → allowed |
| Daylight arithmetic | `bun /tmp/opencode/fb020-probes/pure.ts` | `TICKS_PER_CROP_YEAR=1460`, 4 phases/day; evening daylight overlap 0 on day 320, 2.25 h on day 80 |
| Smoke | `bun run farmbench smoke --seed 1` | 4 phases advanced, no farm mechanics |

## Stage documents

1. [Orientation](01-orientation.md) — operator skill/authority/fatigue/daylight in the observation surface.
2. [Qualification gate](02-qualification-gate.md) — `operatorQualifiedForOperation` and its live callers.
3. [Fatigue gate](03-fatigue-gate.md) — owner and hired-hand fatigue cutoffs at binding and resume.
4. [Daylight gate](04-daylight-gate.md) — phase-capacity daylight overlap and night-lights exception.
5. [Queue selection](05-queue-selection.md) — `selectNextQueuedOrder` and wait-based rotation.
6. [System wiring](06-system-wiring.md) — `createSchedulerSystem` in the canonical tick order.
7. [Negative probe](07-negative-probe.md) — unqualified/fatigued candidate stays unbound.
8. [Evidence and settlement](08-evidence-and-settlement.md) — what the 365-day run does and does not prove.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **F1 (High)** — the work-order view publishes only boolean `operatorQualified`/`daylightLegal`, never the failing gate reason; an agent cannot tell which certificate, skill, fatigue or daylight rule blocked a binding (`observe-views.ts#workOrderGateView`).
2. **F2 (Medium)** — daylight is enforced at phase granularity via `fieldHours`, not per-order/per-operator clock time; the status view exposes no sunrise/sunset or usable-hour detail, so an agent cannot plan "near the daylight edge" (`capacity.ts#phaseCapacity`, `#overlapWithDaylight`).
3. **F3 (Medium)** — the settled-year summary carries no binding-accept/reject telemetry; a 365-day run cannot demonstrate that only qualified operators did settled work, although per-order flags exist mid-run (`cli` run output vs `observe-views.ts#workOrderGateView`).

## Documentation grounding

Read: all non-test `lat.md/*.md` files (excluding `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`) and root `README.md`. Primary anchors: `lat.md/scheduler.md#Scheduling loop`, `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters`, `lat.md/environmental-systems.md#Worker safety`, `lat.md/simulation.md#Tick ordering`, `lat.md/tool-catalog.md#Observation and memory`, `README.md#Rulesets`.
