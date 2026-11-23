# Night-asset-effects farmer — readiness audit index

Scope: one narrow systems lens — **do powered, serviced automation assets apply their night effect and wear exactly once per night, through the public tool surface, across a fixed-seed 365-day season?** The audit adopts an AI agent persona that buys automation, keeps power on and service current, advances nights, watches condition and wear, then cuts power and lets service lapse to see whether effects stop and wear stays single-charged. It is *not* an audit of broad profitability, nutrient/market tech trees, farmer home life, or succession (out of scope per prompt §5).

The headline result: **the two suspected seams are not present** — power and service genuinely gate effects, and wear is charged at most one point per asset per night (verified across 365 nights). The real defects are adjacent: a same-kind asset purchase crashes the Night tick; wear is charged on nights with no effect at all; automation silently dies for ~72% of a season with no agent-visible service signal; and the published `powerKw` demand is cosmetic.

## Probe setup

All observed results below come from real runs of the workspace tree with the repaired Bun (`export PATH="/workspace/.tools:$PATH"`, Bun 1.4.4) and the unique data dir `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-operations-15`. No live model provider was invoked. No `src/`, `tests/`, or `lat.md/` file was modified and nothing was committed. Probe scripts are small TypeScript files under `/tmp/opencode/probe-operations-15/probes/` that import the live source by absolute path and drive `createRun → createSession → invokeTool / invokeBatch`, plus direct engine calls for read-only inspection. JSON outputs were printed and are summarized here; no value was hand-authored.

| Probe | Command | Observed result |
|---|---|---|
| Environment / plumbing | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases, `finalClock {yearIndex:0,day:2,phase:"morning",ticks:4}` |
| Canonical fixed-seed year | `bun run farmbench run --seed 1` | exit 0, `steps:1460`, `finalHash:8a648f99018c…`, `navCents:19359296` |
| P1 orientation | `bun …/probes/p1-orientation.ts` | 36 observation keys, **no automation field**; `get_automation_status` keys `["assets","profiles"]`; `get_power_status` → `{power:null, available:true}`; 7 automation/power tools exposed |
| P2 power gate | `bun …/probes/p2-power-gate.ts` | feeder night 1: condition `100→99` + feed notice; 3-night outage: condition stays `99`, zero feed notices; restored night 4: `99→98` + notice |
| P3 wear/service | `bun …/probes/p3-wear-service.ts` | one rule + one asset → `99` (not `98`); condition trajectory `99→2→1→0` with 0 feed notices on days 98–105; service OK `180000c`, condition `0→100` |
| P4 multi-asset / generator | `bun …/probes/p4-wear-power.ts` | 2 assets sharing `security` ruleKind each worn exactly once; outage with rule → **two** `power_unavailable` notices, no wear; 20 kW generator carried feeder through outage (fuel `200→199 L`), both assets worn once |
| P5 365-day evidence | `bun …/probes/p5-year.ts` | 1460 ticks, `invariantError:null`, 730 execution notices, 100 ventilation + 100 security effect notices, per-asset **max wear 1/night**, 100 nights with wear 1 / 265 with wear 0, final condition `0`, only 56 automation notices visible in observation |
| P6 duplicate assets | `bun …/probes/p6-duplicate.ts` | 2 `security_camera` buys OK, `assetCount:2`, `advance_one_day` **threw** `TypeError: state contains duplicate notice IDs` |
| P7 no-op wear / milker | `bun …/probes/p7-noop-milker.ts` | 100 nights worn, 7 feed deliveries, 92 nights worn with **no effect notice**; robotic-milker path unreachable on stock seed (borrow `INVALID_AMOUNT`, robot `INSUFFICIENT_FUNDS`, 25-head dairy cap < `minScale 40`) |
| P8/P9 feed diagnostic | `bun …/probes/p8-diag.ts`, `p9-feeddiag.ts` | by day 8 herd `head:0` with 1708 kg feed still in inventory → `applyAutomationEffect('auto_feeder')` returns `notes:[]` while wear continues |
| Live-caller tracing | `grep -rn "applyAutomationEffect\|useAutomationAsset\|assetForRule\|powerAvailable\|powerKw\|annualMaintenanceCents" src/` | `applyAutomationEffect` has one caller (`automation.ts:35`); `powerKw` has **no consumer** outside its declaration/literals; `powerAvailable` called at `automation.ts:124,212,258` |

Two validation notes: (1) other processes concurrently edited unrelated `src/` files (`livestock-tick.ts`, `weather.ts`, `lifecycle-drivers.ts`) during the session; none of the automation/power files traced here changed (all mtimes ≤ 15:46 UTC, before the 21:06–21:10 probes), and no probe failed to parse, so no tree mirror was needed. (2) `lat check` could not be executed in this environment — no `lat` CLI is installed and the Lat tool returned a bare `Check failed`; no `lat.md/`, `src/`, or `tests/` file was modified by this audit, so the graph was not touched.

## Stage documents

1. [Orientation](01-orientation.md) — what the agent sees about profiles, assets, power and service before each Night.
2. [Asset profiles](02-asset-profiles.md) — does `AUTOMATION_ASSET_PROFILES` define effect rules and wear/maintenance cost, and are those fields live?
3. [Power gate](03-power-gate.md) — does `powerAvailable` gate the night effect for powered assets only?
4. [Service gate](04-service-gate.md) — does `serviceAutomationAsset` restore eligibility, and does a worn asset stop?
5. [Use](05-use.md) — does `useAutomationAsset` charge wear once, not per call?
6. [Night effect](06-night-effect.md) — does `applyAutomationEffect` apply the effect exactly once per night?
7. [Negative probe](07-negative-probe.md) — cut power / lapse service: does the effect stop and wear avoid double-charge?
8. [Evidence and settlement](08-evidence-and-settlement.md) — does a fixed-seed 365-day year show one effect and one wear charge per night in settled state?

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `automation.ts#applyAssetEffect:43` builds effect-notice ids without asset identity; two same-kind assets throw `TypeError: state contains duplicate notice IDs` and permanently break Night.
2. **High** — `runNightAutomations:267-271` wears an asset before checking whether the effect did anything; P7 measured 100 wear points but only 7 feed deliveries (92 worn nights with no effect notice).
3. **High** — automation is worn out for 265 of 365 nights with no service due-date or observation field; `buildObservation` has no automation slice and `get_automation_status` returns only `{assets, profiles}`.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (per prompt §1; `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**` not read). Primary anchors: `lat.md/scheduler.md#Capital automation`, `lat.md/scheduler.md#Standing night automations`, `lat.md/land-water.md#Farm utilities`, `lat.md/simulation.md#Tick ordering`, `lat.md/simulation.md#Phase clock`, `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/invariants.md#Invariant hub`, `lat.md/state-seams.md#Manure and advanced systems`, `lat.md/finance-night.md#Transfers and compliance`, `lat.md/agent-readiness.md#Agent readiness audits`, `lat.md/navigation.md#Simulation and state`.
