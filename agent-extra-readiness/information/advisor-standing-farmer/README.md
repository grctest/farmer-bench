# Advisor-standing farmer — readiness audit index

Scope: one narrow systems lens — **are published advisor standing bands a live trust signal that changes advice weighting without leaking hidden truth?** The audit adopts an AI agent running a fixed `--seed 1` season through the public tool surface: it pulls advice with `get_advice` and `get_info_network`, reads its band with `get_standing`, varies the standing band, and checks whether the advice value, a real `plant_field` work order, or cash ever change. It does not audit broad farm profitability, sensors/subscriptions pricing, paid consultations, or succession. "What works" is credited only where a live caller chain and an observable effect were found; a published helper with no caller, an advisory-only band, or a metric that cannot change a decision is recorded as a finding.

## Probe setup

All observed results were produced by running the repository through its public tool surface with Bun 1.4.4 (`/workspace/.tools/bun`), with `FARMBENCH_DATA_DIR=/tmp/opencode/probe-information-14` to isolate run storage. No live model provider was invoked. Probes used `createRun({ seed: '1' })` → `createSession` → `invokeTool`; standing bands were varied by cloning the seed-1 run's `finance` block (cash / debt / operating line) before building each session, matching the exact inputs `standingRating` reads. No report value below was hand-authored.

| Probe | Command / instrumentation | Observed |
|---|---|---|
| Smoke | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases, stateHash `e4f7b0d0…` |
| Tool reachability | seed-1 `TOOL_REGISTRY` scan | 403 tools; `get_advice`, `get_standing`, `get_info_network`, `get_field_status`, `plant_field`, `spray_field` all registered |
| Baseline reads | seed-1 `invokeTool` for the three read tools | all `ok:true`; opening cash `10,000,000`, debt `0`, line `5,000,000`, 1 field |
| Standing-band variation | seed-1 clones → `get_standing` for good/watch/poor finance | band reports `good` / `watch` / `poor` respectively; only the displayed `standing` field changes |
| Paid advice contrast | seed-1 `get_advice {source:'extension_bulletin', topic:'price'}` at all three bands | `value: 350.48`, `error: 109.52` at every band; `hasTruth:false`, `hasStanding:false` |
| Work-order contrast | seed-1 `plant_field {fieldId:'F-001', cropId:'corn', seedUnits:100}` at all three bands | byte-identical `WO-001` active order at every band (same `seedCostCents:30`, same `effectData`, same `warnings`) |
| Truth scan | seed-1 `get_advice` paid observation keys + `get_info_network` keys | observation keys `sourceId,kind,value,error,accuracy,bias,conflictOfInterest`; `get_info_network` has no standing/weight/truth key |
| Reputation price | seed-1 direct calls to `reputationPriceMultiplier` | score 0→`0.95`, 50→`1.0`, 100→`1.05` (live, but from reputation scores, not `standingRating`) |
| Full season | seed-1 `createSession` + 1460 `end_phase`/`end_day` calls | `ticksAdvanced:1460`, `finalClock {yearIndex:1, day:1, phase:'morning', ticks:1460}`; standing/advice/info-network still `ok` at end |

## Stage documents

1. [Standing contract](01-standing-contract.md) — what `standingRating` actually computes and where it is displayed.
2. [Advice shaping](02-advice-shaping.md) — what `advisorAdvice` does and why its output never reaches `get_advice`.
3. [Tool surface](03-tool-surface.md) — what `get_advice`, `get_info_network` and `get_standing` expose.
4. [Weighting change](04-weighting-change.md) — seed-1 contrast proving a band change is inert.
5. [Truth guard](05-truth-guard.md) — verification that hidden `truth` is not published.
6. [Reputation link](06-reputation-link.md) — the live `reputationPriceMultiplier` path and its disconnect from standing.
7. [Decision](07-decision.md) — whether advice reweighting reaches a real `plant_field` / `spray_field` order.
8. [Evidence and settlement](08-evidence-and-settlement.md) — whether the band changes cash/state or is display-only.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `advisorAdvice` has no live caller (only a public re-export); no standing-weighted advice exists on any production path.
2. **High** — `standingRating` is display-only in `get_standing`; a good→watch→poor band change leaves paid advice and `plant_field` byte-identical at `--seed 1`.
3. **High** — no per-advisor standing/trust signal is modeled at all; accuracy/bias are published, but the conflict-of-interest fidelity helper (`adviceQualityMultiplier`) is dead, so conflict data never reduces the error band.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (per prompt §1). Primary anchors: `lat.md/information-programs.md#Advice and rumours` (lines 7–11), `lat.md/community-welfare.md#Counterparty reputation` (lines 19–23), `lat.md/engine-support.md#Advisories and evidence` (lines 13–17), `lat.md/tool-catalog.md#Info, compliance, and systems` (line 41), `lat.md/tools.md#Observations` (lines 19–24), `lat.md/public-api.md#API surface` (lines 7–11), `lat.md/simulation.md#Phase clock` (lines 7–11).
