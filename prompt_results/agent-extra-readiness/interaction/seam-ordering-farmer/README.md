# Seam-ordering farmer — readiness audit index

Scope: one narrow systems lens — **same-tick producers run before consumers in the canonical order**. The audit follows a fixed `--seed 1` season through the public tool surface and the engine tick loop, checking whether agronomy's fresh `trafficable` write actually reaches the scheduler that ticks on it. It does not audit broad profitability, home life, succession, marketing, or unrelated tech trees. No live model provider was invoked.

Bottom line: the guarantee does **not** hold. `scheduler` is ordered before `agronomy` in both `CANONICAL_SYSTEM_ORDER` and the assembled system set, so the scheduler consumes the previous tick's trafficability. A controlled flood probe turns a till order from `complete` (stale read) into `paused_weather / field not trafficable` (fresh read).

## Probe setup

All probes ran in `/workspace/farmer-bench` with `export PATH="/workspace/.tools:$PATH"` (Bun 1.4.4) and a unique `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-interaction-07`. Probe scripts were written only under `/tmp/opencode/probe-interaction-07/`; no `src/`, `tests/`, `lat.md/`, or other project code was modified. During the session other processes edited `src/` concurrently (the public no-op `finalHash` drifted from `21cf24d5…` to `5be0f980…` between probes), so engine-level comparisons were made with two replays inside one process.

| Probe | Command | Observed result |
|---|---|---|
| Bun / smoke | `bun --version`; `bun run farmbench smoke --seed 1` | `1.4.4`; `phasesAdvanced: 4`, `finalClock {yearIndex:0,day:2,phase:morning,ticks:4}`, `stateHash e4f7b0d0…` |
| Fixed-seed no-op year (×3) | `bun run farmbench run --seed 1` | `steps: 1460`, `navCents: 20052656`; replays A/B identical `finalHash 5be0f980e8e0ecbefa2941d9593bd600d82b64c43999657100ffaf1e6ca979fa` (earlier probe `21cf24d5…`, concurrent-edit drift) |
| Fixed-seed scripted year (×2) | `bun run farmbench run --seed 1 --driver scripted_farm_year` | exit 1 both times, `Canonical JSON does not allow values of type undefined` |
| Order/functional/replay probe | `bun /tmp/opencode/probe-interaction-07/probe-seam.ts` | canonical indices scheduler=3, agronomy=4; assembled order `scheduler` then `agronomy`; corrected order rejected: `tick systems must follow canonical order; scheduler is out of order`; flood case stale→`complete`, fresh→`paused_weather / field not trafficable`; 9/1460 divergence ticks; two replays bit-identical (`finalHash 8276a8c9…`, `deterministic: true`) |
| Tool/observation probe | `bun /tmp/opencode/probe-interaction-07/probe-tools.ts` | `get_fields` ok, `get_field_status` ok, both carry `trafficable`; `buildObservation` 30 keys including `fields[].trafficable`; `endPhase` advanced morning→afternoon |
| Scripted stack probe | `bun /tmp/opencode/probe-interaction-07/probe-scripted.ts` | `TypeError` at `src/farmbench/core/canonical.ts#encode:90` via `runner/scripted.ts:782` (`snapshot`) |
| Baseline gate | `bun run check` | exit 1, `Found 111 errors`, `288 warnings`, `No fixes applied` (pre-existing/concurrent lint state; nothing in this audit touches source) |

## Stage documents

1. [Orientation](01-orientation.md) — cross-system state an agent can see before/after a tick.
2. [Canonical order](02-canonical-order.md) — `CANONICAL_SYSTEM_ORDER` producer-vs-consumer placement.
3. [Tick driver](03-tick-driver.md) — `runTick` live callers and per-phase execution.
4. [Producer system](04-producer-system.md) — `createAgronomySystem` writes `trafficable`.
5. [Consumer system](05-consumer-system.md) — `runScheduler` reads `field.trafficable`.
6. [Same-tick dependency](06-same-tick-dependency.md) — flood probe: stale vs fresh consumer decision.
7. [Determinism replay](07-determinism-replay.md) — fixed-seed replay and ordering drift count.
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day observable evidence and settlement.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — scheduler is ordered before agronomy in `tick.ts#CANONICAL_SYSTEM_ORDER` and `systems.ts#createStandardSystems`; the consumer reads stale trafficability and completes work the producer would have paused (`--seed 1` flood probe).
2. **High** — the fixed-seed scripted 365-day driver aborts at `runner/scripted.ts#snapshot` with a canonical-JSON `undefined` error, so the reference evidence cannot be regenerated.
3. **High** — observation and work-order tools publish fresh trafficability, but nothing exposes the value the scheduler actually consumed, so the seam is invisible to an agent.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` docs plus root `README.md` (tests, plans, deferred, and `.cache` excluded). Primary anchors: `lat.md/simulation.md#Tick ordering:13-17`, `#Determinism:19-23`; `lat.md/architecture.md#Rulesets and comparability:21-25`; `lat.md/scheduler.md#Scheduling loop:31-35`; `lat.md/design-decisions.md#Comparability contracts:13-17` and `#Hash order:25-29`; `lat.md/tools.md#Observations:19-25`; `lat.md/tool-domains.md#Schema fallbacks:31-35`; `lat.md/agent-readiness.md:95`; `lat.md/testing.md#Golden runs:19-23`; `lat.md/crops.md:17` (`createAgronomySystem`).
