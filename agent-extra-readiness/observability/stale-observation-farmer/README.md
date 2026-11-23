# Stale-observation farmer — readiness audit index

Scope: one narrow systems lens — **can an agent distinguish a fresh reading from a stale one before acting, and is that distinction live, observable and correct?** The audit adopts a `--seed 1` agent playing a 365-day season through the public dispatcher, buys imagery, ages it, and traces the date arithmetic, alert timing, enabling tool, sensor-noise path, and action/settlement. It does not audit broad farm profitability, unrelated tech trees, farm home life, or succession. Suspected seam under test: `imageryAlerts` fires only after expiry and names no enabling tool, while `sensorNoiseMultiplier` may be published without reaching the imagery reading.

## Probe setup

All observed results below were produced by actually running the tree through its public tool surface with the working Bun at `/workspace/.tools/bun` (default `bun` in PATH is broken). No live model provider was invoked: the probe drives `createRun` → `createSession` → `invokeTool` only, plus direct pure-function calls to the named helpers. A unique `FARMBENCH_DATA_DIR` was used. No report value was hand-authored.

Probes actually executed:

| Probe | Command | Observed |
|---|---|---|
| Env / smoke | `export PATH="/workspace/.tools:$PATH"; bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases, terminal hash `e4f7b0d0…` |
| Main `--seed 1` probe | `bun /tmp/opencode/probe-stale-obs.ts`, `FARMBENCH_DATA_DIR=/tmp/opencode/probe-observability-09` | stages 1–8 below; exit 0 |
| Tool/schema introspection | `bun /tmp/opencode/probe-facts.ts` | 3 imagery tools in registry + schemas; fallback keys include `fieldId`/`productId`/`orderId` |
| Zone-invalidity isolation | `bun /tmp/opencode/probe-zone.ts` | `soil_test precision_grid` emits zones with `yieldPotentialPct` 101/102 (>100) |
| 365-day walk (inside main probe) | `createRun({seed:'1'})` → dispatcher walk to `day 365` | 1456 ticks; 15 days without stale alert, 349 days with; 0 work orders |

**Concurrent-edit note.** The main probe initially aborted at stage 5 with `TypeError: field F-001 management zone Z-03 is invalid` (`assertManagementZone`, `invariants-advanced-systems.ts:821`). Isolation showed the live `src/farmbench/tools/registry/field-work.ts` (mtime 2026-11-22 13:37 UTC, edited during this session) makes `precisionGridPrescription` emit `yieldPotentialPct > 100`, which fails the next tick's `optionalPercent` gate. Per the environment rules the tree was **not** edited; the probe clamps `yieldPotentialPct` in its in-memory probe state only (recorded as `zoneWorkaround.rawYieldPotentialPct: [94,97,102]`), which is unrelated to the staleness math. The defect itself is recorded as finding F2 and should be re-verified after concurrent edits settle.

## Probe setup table — commands actually run

| # | Command | Observed result |
|---|---|---|
| 1 | `bun run farmbench --help` | smoke/run/play/season commands listed; no provider invoked |
| 2 | `bun run farmbench smoke --seed 1` | exit 0, `smoke_completed` |
| 3 | `bun /tmp/opencode/probe-stale-obs.ts` (env above) | exit 0; full JSON at `/tmp/opencode/stale-obs-out.json` |
| 4 | `bun /tmp/opencode/probe-facts.ts` | imagery schemas present; fallback arg keys present |
| 5 | `bun /tmp/opencode/probe-zone.ts` | `code: OK`, 3 zones, Z-03 `yieldPotentialPct: 102` |
| 6 | `bun /tmp/opencode/probe-stale-obs.ts` (first attempt) | exit 2 at `stage5`: next-tick invariant crash from F2 |

## Stage documents

1. [Tool exposure](01-tool-exposure.md) — imagery tools registered, routed and callable from a fixed-seed run.
2. [Date arithmetic](02-date-arithmetic.md) — `infoNotExpired` / `offsetInfoDays` and the boundary they compute.
3. [Reading validity](03-reading-validity.md) — `validUntilDay` derivation from ordered date and revisit band.
4. [Stale alert timing](04-stale-alert-timing.md) — when `imageryAlerts` actually fires and where it is surfaced.
5. [Enabling tool](05-enabling-tool.md) — whether a stale/unusable reading names a tool that can refresh or apply it.
6. [Sensor noise](06-sensor-noise.md) — whether `sensorNoiseMultiplier` reaches an installed sensor and the reading's confidence.
7. [Action](07-action.md) — whether a fresh reading can be applied through a real tool and settle a real effect.
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day observable evidence and whether the mechanic is cosmetic.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `imageryAlerts` fires only *after* `validUntilDay` (0 pre-expiry days in the seed-1 year; first alert day 16 for a reading valid through day 15) and the alert shape names no enabling tool; when it fires `applyImageryPrescription` returns `PRECONDITION_FAILED`, so the agent learns "stale" too late to act.
2. **Critical** — the only enabling tool for creating the management zones a prescription needs (`soil_test {samplingMode:'precision_grid'}`) writes `yieldPotentialPct: 101–102`, failing `assertManagementZone` on the next tick and aborting the season; observed with `--seed 1`.
3. **High** — `infoNotExpired`, the doc-named freshness primitive, has no caller in the imagery/advice/letters chain; imagery uses divergent inline arithmetic, and buying a soil probe changes scouting noise 1 → 0.62 while imagery confidence stays 0.808 (no sensor term).

## Documentation grounding

Design intent read: **all non-test `lat.md/*.md` files plus root `README.md`** (per the prompt's section 1); `plans/`, `deferred/`, `lat.md/tests/**`, and `lat.md/.cache/**` were not read. Primary anchors: `lat.md/information-programs.md#Information dating:39-43`, `lat.md/information-programs.md#Sensors and subscriptions:13-17`, `lat.md/crops.md#Precision imagery and decision support:69-73`, `lat.md/tools.md#Observations:19-25`, `lat.md/tool-domains.md#Schema fallbacks:31-35`, `lat.md/tool-catalog.md#Observation and memory:7-11`, `lat.md/core-primitives.md#Calendar:25-29`, `lat.md/land-water#Farm utilities:51-57`, `lat.md/state-seams.md#Herds, community, and compliance:13-17`.
