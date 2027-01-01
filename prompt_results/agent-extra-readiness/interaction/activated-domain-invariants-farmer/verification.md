# Verification

Re-verification on 2026-12-29 against the current `src/`, `lat.md/` and `prompt_results/`
tree. Two evidence classes are used: `source-verified` (live-caller traces) and
`runtime-probed` (fixed-seed `--seed 1` dispatcher probes under `probes/`).

## Source anchors and live callers

| Anchor | File present | Symbol present | Live caller(s) |
|---|---|---|---|
| `src/farmbench/engine/active-domains.ts#activeDomains` | yes | yes | `hasDomain` → `dispatcher.ts:1306`, `registry.ts:1105`; `observe.ts:6029`; `dispatcher.ts:1314` |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | `dispatcher.ts:1660`, `tick.ts:122`, `facade.ts:221/281/337/386`, `snapshot-storage.ts:378` |
| `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` | yes | yes | `observe.ts`, `observe-views.ts:625`, `providers/prompt.ts:374`, `profit-levers.ts:42` (via `visibleValidatedProfitOpportunities`) |
| `src/farmbench/engine/automation.ts#runNightAutomations` | yes | yes | `scheduler/index.ts:2326` (Night tick of `createStandardSystems`) |

Additional helpers named by the docs:

| Symbol | Status |
|---|---|
| `hasDomain` | live (`dispatcher.ts:1306`, `registry.ts:1105`) |
| `domainCapabilityMap` | live (`observe.ts:6030`, `observe-alerts.ts:2142`) |
| `assertDomainCapabilities` | live (`facade.ts:223,283,338,388`) — but tautological (F7) |
| `enterpriseCapabilityReport` | live in dashboard session layer (`observation.ts:5195`) — not in provider observation |
| `activeEnterpriseDomains` | **zero live callers** (F5) |
| `visibleValidatedProfitOpportunities` | live (`profit-levers.ts:42`, `observe-views.ts:7968`, `observation.ts:5182`) |
| `stateInvariantVerdicts` | live (integrity desk / diagnostics) |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/invariants.md#Invariant hub` | yes |
| `lat.md/state-model.md#Active domains` | yes |
| `lat.md/tools.md#Observations` | yes |
| `lat.md/scheduler.md#Standing night automations` | yes |

## Probes (all seed `"1"`, public tool surface)

| Probe | What it shows | Output |
|---|---|---|
| `probes/probe-01-domain-activation-orientation.seed1.ts` | activates all 8 domains; compares `activeDomains`, `get_observation.domains`, `capabilities`, opportunity slice, `availableTools` | `.seed1.out` |
| `probes/probe-02-invariant-coverage.seed1.ts` | 85 hub verdicts; 7 domain corruptions fail fast | `.seed1.out` |
| `probes/probe-03-night-automation-coverage.seed1.ts` | live Night tick; `lastAutomationNight` execution; per-domain Night deltas; rule-kind/asset mapping | `.seed1.out` |

All probes were run from the repository root with `bun` (`bun <script>`); no `src/`, tests,
catalogs, config or `lat.md/` files were modified. Probe 02 mutates an in-memory
`structuredClone` purely to exercise the invariant gate; it never touches the session state
or the committed tree.

## Determinism / environment

- Seed `"1"` is fixed on all three probes.
- Environment note: a full 365-day live dispatcher year at ~10 s+ per simulated day (4 phases)
  is impractical here. The year-scale loop with active optional domains was therefore not
  executed live; `docs/reference/scripted-year-baseline.json` (seed 1, 365 days, scripted
  driver, no optional-domain activation) and `realism/bench/bench.json` (seed 1, 1460 ticks)
  are cited only as committed reference context and cannot substitute for an activated-domain
  live year. This limitation is repeated in [08-evidence-and-settlement.md](08-evidence-and-settlement.md).

## Summary

- Anchors checked: 4 live-caller chains + 8 helper checks.
- Missing anchors: 0.
- Zero-caller helpers: 1 (`activeEnterpriseDomains`).
- lat.md references unresolved: 0.
- Runtime-probed domains activated: 8/8 (seed 1).
- Validator fail-fast on each active domain: 7/7 injected corruptions caught.
- Opportunity levers surfaced post-activation: 5/8 complete, 3/8 partial (F1/F2/F4).

## Implementation verification (2026-12-31)

All commands were run from the repository root. Fresh probe outputs are saved
as `probes/*.seed1.after.out`; the original `.seed1.out` files are unchanged.

| Command | Result |
|---|---|
| `bunx biome check --write src/farmbench/engine/profit-opportunities.ts src/farmbench/engine/active-domains.ts src/farmbench/engine/domain-coverage.ts src/farmbench/engine/observe.ts src/farmbench/engine/automation.ts src/farmbench/engine/state/invariants.ts src/farmbench/engine/state/invariants-extra.ts` | pass (only pre-existing `noShadow` warning in automation.ts) |
| `bunx biome check tests/unit/engine/activated-domain-coverage.test.ts` | pass |
| `bun test tests/unit/engine/activated-domain-coverage.test.ts` | 8 pass, 0 fail |
| `bun test tests/unit/engine/crop-animal-expansion.test.ts` | 17 pass, 0 fail |
| `bun test tests/unit/engine/observe-cache.test.ts tests/unit/runner/observe-status-tools.test.ts` | 14 pass, 0 fail |
| `bun test tests/unit/engine/automation-rules.test.ts` | 4 pass, 0 fail (updated no-rules contract) |
| `bun test tests/unit/engine/enh-slice-27b.test.ts` | target test passes; 1 unrelated pre-existing drainage-climate failure |
| `bun test tests/unit/engine/enh-w43-observation-visibility.test.ts tests/unit/engine/invariants.test.ts` | invariants 14 pass; 1 unrelated pre-existing `perennial` ranking failure |
| `bun test tests/unit/agent-readiness-v2-p2-crossfile.test.ts tests/unit/runner/agent-surface.test.ts` | 32 pass; 3 unrelated pre-existing failures (pond tick timeout, CRP lease validation, seed fuzz) |
| `bun prompt_results/agent-extra-readiness/interaction/activated-domain-invariants-farmer/probes/probe-01-domain-activation-orientation.seed1.ts` | exit 0; final domains 8/8; observation slice `[sell_structure, bees, machinery_service, poultry, crop, pond_care, manure, apply_eqip_preapproval]`; capabilities now include `farm` and `bees` |
| `bun prompt_results/agent-extra-readiness/interaction/activated-domain-invariants-farmer/probes/probe-02-invariant-coverage.seed1.ts` | exit 0; `hubDomainCount: 87`, all baseline verdicts OK, 7/7 corruptions fail fast, pond corruption fails under `aquaculture` |
| `bun prompt_results/agent-extra-readiness/interaction/activated-domain-invariants-farmer/probes/probe-03-night-automation-coverage.seed1.ts` | exit 0; `lastAutomationNight` recorded with the irrigation execution, notices present, herd/apiary/manure Night deltas observed |
| `bun run lat-coverage` | no coverage errors for `domain-coverage.ts`, `active-domains.ts` or the new test file (pre-existing repo-wide errors remain) |
| `lat check` | no new errors in `lat.md/state-model.md` or the added test section (266 pre-existing repo-wide errors remain) |
| `bunx tsc --noEmit -p /tmp/tsconfig.extra.json` (scoped to touched files and their imports) | timed out at 240s (environment-limited); no type result obtained |
| `rg -n "activeEnterpriseDomains|assertDomainCapabilities" src tests lat.md` | zero matches |

### Implementation notes

- `manure` and `pond_care` levers, the `machinery_service` lever, `pond`
  relevance bump and `domainCoverage` observation block are all covered by
  `tests/unit/engine/activated-domain-coverage.test.ts`.
- The unconditional `lastAutomationNight` stamp makes
  `docs/reference/*.json`, `realism/bench/bench.json` and `tests/golden/*`
  canonical hashes stale for runs crossing a Night; these artifacts were not
  regenerated in this environment, per the task limits.
