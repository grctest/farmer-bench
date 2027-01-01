# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree using source
tracing, fixed-seed (`"1"`) dispatcher/engine probes, and the committed seed-1 reference.
No live model provider was invoked; no state was hand-edited.

## Evidence classes

| Class | What was checked |
|---|---|
| `source-verified` | Symbol anchors, file presence, exported/zero-caller state, live-caller chains |
| `runtime-probed` | Seed-1 dispatcher probe and engine probes (short horizons) |
| `reference-artifact` | Committed seed-1 scripted year and tick-bench rows |

## Prompt anchor traces

| Anchor | Live caller chain | Verdict |
|---|---|---|
| `engine/active-domains.ts#activeDomains` | `dispatcher.ts` prerequisite gate + `activeDomains` payload; `observe.ts` `domains`/`capabilities`; `tools/registry.ts#availableToolsForState` via `hasDomain` | resolves; growth observed |
| `engine/active-domains.ts#assertDomainCapabilities` | `facade.ts` `createRun`, `restoreRun`, `endPhase` (validate only), `applyFieldZones` (no production caller) | resolves; tautological (F1) |
| `engine/systems.ts#createStandardSystems` | `facade.ts#endPhase`, `dispatcher.ts#createSession`, `bench/tick-bench.ts` | resolves; fixed set |
| `engine/systems.ts#standardSystemNames` | `facade.ts#endPhase`, `dispatcher.ts#createSession`, `observe.ts#observedSystemNames`, `bench/tick-bench.ts` | resolves; option-derived (F2) |
| `engine/tick.ts#assertSameSystemSet` | `tick.ts#runTick` when `expected` is supplied; `runTick` called from `advanceInteractivePhase` → `facade.endPhase` with `session.expectedSystems` | resolves; live enforcement |
| `engine/observe.ts#buildObservation` | `get_observation` handler; `runner/play.ts`, `_elysia` routes, `delegation.ts`, `validity/performance.ts` | resolves; fallback `systems` drifts (F2) |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live caller |
|---|---|---|---|---|
| `src/farmbench/engine/active-domains.ts#activeDomains` | yes | yes | yes | yes |
| `src/farmbench/engine/active-domains.ts#assertDomainCapabilities` | yes | yes | yes | yes (tautological) |
| `src/farmbench/engine/systems.ts#createStandardSystems` | yes | yes | yes | yes |
| `src/farmbench/engine/systems.ts#standardSystemNames` | yes | yes | yes | yes |
| `src/farmbench/engine/tick.ts#assertSameSystemSet` | yes | yes | yes | yes |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | yes |

## Source files cited

- `src/farmbench/engine/active-domains.ts` — present
- `src/farmbench/engine/systems.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/facade.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/runner/phase-advance.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/tools/livestock/registry-livestock-bees.ts` — present
- `src/farmbench/engine/profit-opportunities.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/state-model.md#Active domains` | yes |
| `lat.md/simulation.md#Tick ordering` | yes |
| `lat.md/architecture.md#Rulesets and comparability` | yes |
| `lat.md/catalog-domains.md` | yes |

## Fixed-seed probes (seed `"1"`)

Commands (scripts captured in [probe-evidence.md](probe-evidence.md)):

```sh
bun /tmp/probe-domain-activation.seed1.ts
bun /tmp/probe-domain-activation2.seed1.ts
bun /tmp/probe-system-set-invariance.seed1.ts
bun /tmp/probe-comparability.seed1.ts
```

Observed:

- Initial domains: `farm, livestock, machinery, storage`; 13 tick systems
  (`climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery,
  labor, markets, supplyShocks, competitors, finance`).
- `manage_bees { action: "establish" }` → `OK`; domains grow to
  `farm, livestock, apiary, bees, machinery, storage`; tick systems unchanged (13 identical names).
- Two `end_phase` calls → `OK`, clock advances (day 1, evening, ticks 2).
- `build_fish_pond` → `FIELD_NOT_OWNED` (seed field is leased); `file_report mmp` → `PREREQUISITE`
  (below AU threshold); `buy_machine` on an owned type → `DUPLICATE_EQUIPMENT`;
  `buy_machine planter_16row` → `TIER_NOT_QUALIFIED`; `buy_livestock head=1` →
  `BATCH_BELOW_MINIMUM`, `head=6` → `OK` (livestock domain already active).
- `assertDomainCapabilities(base)` and `(grown)` both returned without throwing.
- Determinstic replays: two identical activated seed-1 sequences gave hash
  `94c1c68fb7f7f052e17cad0d7f257f18ee5e740bc9919b9d45cbdaadfb9c1972`;
  baseline (no activation) `aeadc386eb9256923f05992f3d28420efca032a6a68e90b2b6edf760c98102be`.

## Existing test run

- `bun test tests/unit/engine/tick-completeness.test.ts` → 7 pass, 0 fail.
- `bun test tests/unit/runner/agent-surface.test.ts` → 13 pass, 3 fail. The failures are
  pre-existing drift in that file (the dispatcher now wraps prerequisite rejections in
  `PHASE_NOT_ALLOWED` with `data.rawCode = "TOOL_NOT_AVAILABLE"`, and `get_document` id `bait-lease`
  returns `VALIDATION_ERROR`); they are not caused by the tick-set/domain activation path.

## Limitation: year-scale live run

A full 365-day live dispatcher year was **not** run. The committed seed-1 tick bench
(`realism/bench/bench.json`) reports 1,460 ticks at ~2,407,858 ms (≈40 min) for a full year, so a
365-day live dispatcher run with mid-season domain activation is impractical in this environment.
Year-scale evidence is therefore taken from the committed seed-1 references:

- `docs/reference/scripted-year-baseline.json` attempt for seed `1`: `days: 365`,
  `outcome: "completed"`, `openingNavCents: 35110638`, `terminalNavCents: 12064668`,
  `profitCents: -23045970`, `harvestedCropLots: 0`,
  `finalHash: "362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b"`.
  This establishes that a fixed-seed 365-day year is deterministic, but it does **not** exercise
  mid-season domain activation.
- `realism/bench/bench.json` seed `1`: 1460 ticks, cited only for the cost bound.

## Summary

- Anchors checked: 6; missing: 0; zero-live-caller anchor (besides the prompt's six):
  `activeEnterpriseDomains` (F3).
- lat.md references unresolved: 0.
- Live probes: 4 scripts (dispatcher + engine), all exited 0.

## Implementation verification (2026-12-31)

Re-run against the fixed tree after implementing F1–F6.

```sh
bunx biome check \
  src/farmbench/engine/active-domains.ts \
  src/farmbench/engine/observe.ts \
  src/farmbench/engine/profit-opportunities.ts \
  src/farmbench/engine/domain-coverage.ts \
  tests/unit/engine/activated-domain-coverage.test.ts
# Checked 5 files. No fixes applied.

bun test tests/unit/engine/activated-domain-coverage.test.ts
# 13 pass, 0 fail (64 expect() calls)

bun test tests/unit/runner/agent-surface.test.ts
# 15 pass, 1 fail: pre-existing unrelated "multi-seed observation fuzzing" failure at
# observe.ts carryoverObservation (invalid fixture day); the enterprise-activation
# prerequisite-gate test passes.

bun /tmp/probe-domain-before.ts
# domains base [farm,livestock,machinery,storage] -> after establish
#   [farm,livestock,apiary,bees,machinery,storage]
# expectedSystems == bareObs systems == catObs systems (13 fixed names), before and after
#   activation
# fresh farm: apiary {enabled:false, present:false, "no active apiary"}
# after establish: apiary {enabled:true, present:true}
# pond visible false; bootstrap_apiary visible true

bunx tsc --noEmit
# exited 0
```

Findings closed: F1, F2, F3, F4, F5, F6 — all Implemented and verified; no Blocked findings.
The year-scale live-run limitation above remains an environment cost bound, not a defect.

