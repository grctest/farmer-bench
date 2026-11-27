# Observability-fidelity farmer — readiness audit index

Scope: one narrow systems lens — **do fidelity levels edit only the prompt view and never canonical state or tool payloads?** The audit runs fixed `--seed 1` through the public dispatcher/tool surface at `full`, `noisy`, `delayed` and `missing`, compares prompt views and tool payloads, then checks that identical tool calls mutate identical canonical state and settle identically. It does not audit broad farm profitability, adapter formatting, retry telemetry, or farm home/succession life.

## Probe setup

All observed results below came from actual runs. The workspace `bun` is broken, so every command used `export PATH="/workspace/.tools:$PATH"`, and every run used a unique `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-information-10`. No live model provider was invoked. Probe scripts live outside the repo under `/tmp/opencode/`; no `src/`, `tests/`, `lat.md/` file or git index was modified.

| Probe | Command | Observed |
|---|---|---|
| Environment smoke | `bun run farmbench smoke --seed 1` | `phasesAdvanced: 4`, `finalClock.ticks: 4`, `stateHash e4f7b0d0…` |
| CLI no-op fidelity sweep | `bun run farmbench run --seed 1 --observability <level>` for `full/noisy/delayed/missing` | all exit 0; output `runConfig.profileIds` carries `observability:<level>`; `missing` reports `observabilityLevel:"missing"` but cannot be stored in the state seam |
| CLI scripted year | `bun run farmbench run --seed 1 --driver scripted_farm_year --observability full` / `noisy` | `navCents 18909070`, `profitCents -7676930` identical, but `finalHash 25011b20…` vs `889fc670…`; `delayed`/`missing` blocked by a transient concurrent-agent syntax error at `src/farmbench/engine/soil-grading.ts:268` |
| Canonical baseline + creation (probe §1) | `bun /tmp/opencode/observability-probe.ts` | baseline `stateHash a103cd89…`, `runConfig undefined`; `createRun({observability})` → `b1305710…/6851a1ea…/c22943f5…` for full/noisy/delayed; `missing` throws `unknown observability level: missing` |
| Provenance stamping (probe §2) | same | stamping full/noisy/delayed/missing onto one clean state yields four distinct state hashes (`5ad865bd…/214f0de9…/6edbe75c…/2fb30150…`); `missing` omits `state.runConfig.observability` but keeps `observability:missing` in `profileIds` |
| No-op year hashes (probe §3) | same | 1460 steps at every level, `navCents 21175513` everywhere, terminal hashes `8ef4a986…` / `882805c7…` / `16a79148…` / `125b56a9…` |
| Round-trip (probe §4–6) | same | clean state + session-only fidelity: identical `stateHash e2187602…` after identical calls at all four levels; mutation results identical; `get_observation` payload differs (`soilWaterMm 140 → 148.57`, `healthPct 100 → 97.2`, injected `observability` metadata; `missing` drops field 0) |
| 365-day settlement (probe §7) | same | direct `runScriptedFarmYears('1',1,…)` without provenance stamping: `finalHash d10cbf01…`, `navCents 18909506`, `profit -7676494`, `soldLots 1`, `cropRevenue 439926` identical at all four levels |
| Transform purity (probe §8–9) | same | state and observation JSON unchanged by `applyObservability`; noisy deterministic; 403 tools exposed, only `get_observation` is fidelity-related |
| Alert/record projection | `bun /tmp/opencode/observability-purity-probe.ts` and a 20-record `applyAgentObservability` check | `noisy` injects `observability:ambiguous-alert` at tick 3; `missing` drops one field in `get_observation`; projected read payload at `missing` drops `fields 20→17`, `records 20→18`, keeps `fieldHistory 20→20`; every projected read payload gains `observability` metadata |

## Stage documents

1. [Canonical baseline](01-canonical-baseline.md) — seed-1 opening state, the four-phase clock, and what "canonical" means.
2. [Prompt view](02-prompt-view.md) — `applyObservability` at the prompt boundary and what each level changes.
3. [Observation build](03-observation-build.md) — `buildObservation` is fidelity-free; fidelity is applied after.
4. [Tool payloads](04-tool-payloads.md) — dispatcher projection of read-tool results and what stays canonical.
5. [Alerts](05-alerts.md) — canonical alerts vs fidelity-fabricated alerts and hidden-truth withholding.
6. [Round trip](06-round-trip.md) — identical tool calls across levels and the state-hash divergence introduced by provenance stamping.
7. [Settlement](07-settlement.md) — cash, NAV and 365-day outcomes across fidelity levels.
8. [Evidence and settlement](08-evidence-and-settlement.md) — what a fixed-seed year proves and what the manifests record.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — fidelity labels are stamped into canonical `FarmState.runConfig`, so `stateHash`/`finalHash` differ across levels for identical seed and actions (`run --observability` probe: `8ef4a986…` vs `882805c7…` vs `16a79148…` vs `125b56a9…`).
2. **High** — fidelity projects *read-tool payloads*, not just prompt text: `get_observation` returns noised `soilWaterMm 148.57` and `healthPct 97.2` instead of canonical `140`/`100`, plus an `observability` metadata object.
3. **High** — the advertised `missing` level is not representable: `createRun({observability:'missing'})` throws, catalog/invariant/state union define only three levels, and season provenance downgrades it to `full`.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (per the prompt's section 1). Primary anchors: `lat.md/providers.md#Fidelity and perturbation`, `lat.md/tools.md#Observations`, `lat.md/runner-internals.md#Session snapshots and perturbation`, `lat.md/catalog.md#Run configuration`, `lat.md/simulation#Phase clock`, `lat.md/state-model#Core and extensions`, `lat.md/design-decisions#Determinism first`, `lat.md/validity#Publication gates`, `lat.md/tool-domains#Schema fallbacks`, `lat.md/runner-scripts#Scripted farm driver`.
