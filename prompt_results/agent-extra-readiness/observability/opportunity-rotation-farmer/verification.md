# Verification

Re-derived on 2026-12-29 against the current `src/` and `lat.md/` tree with source tracing, a fixed-seed `--seed 1` dispatcher probe, and the existing opportunity unit tests.

## Method

- **Source verification**: traced every symbol named by the lens (`visibleProfitOpportunities`, `buildObservation`, `selectObservedOpportunities`, `MAX_OBSERVED_OPPORTUNITIES`, `assertOpportunityRelevanceCoverage`, `opportunityAvailabilityReport`, `visibleValidatedProfitOpportunities`, `activeDomains`) to a live caller in `src/farmbench`.
- **Runtime probe (seed 1)**: `createRun({ seed: '1' })` → `createSession(run)` → `invokeTool(session, ...)` using the transactional dispatcher, plus `buildObservation`/`buildDayPrompt` on the same state.
- **Test verification**: ran the opportunity-focused unit tests (6/6 pass).
- **Year-scale limitation**: a live 365-day dispatcher year is impractical here (each simulated day takes ~14.7 s in this container, so ~90 minutes for one seed). Year-scale evidence therefore relies on source verification and the committed seed-1 reference artifact, which is inspected below and found not to carry opportunity rotation data.
- **Probe scripts**: temporary files under `/tmp/opp-probe/` (not committed; no repo files other than this report folder were touched).

## Source symbol anchors

| Anchor | File present | Symbol present | Live caller chain | Evidence class |
|---|---|---|---|---|
| `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` | yes | yes, exported | `observe-views.ts:7968` (via `visibleValidatedProfitOpportunities`) → `observe.ts:5999` → `registry/observe.ts:350` (`get_observation`) → dispatcher; also `providers/prompt.ts:374`; also `profit-levers.ts:42` (`get_profit_levers`) | `source-verified`, `runtime-probed (seed 1)` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes, exported | `registry/observe.ts:350` (`get_observation`); `observe.ts:1079` (`observationDelta`); `runner/delegation.ts:123`; `runner/play.ts:176`; `validity/performance.ts:188` | `source-verified`, `runtime-probed (seed 1)` |
| `src/farmbench/engine/observe.ts#selectObservedOpportunities` | yes | yes, module-local | `observe.ts:5999` inside `buildObservation` | `source-verified`, `runtime-probed (seed 1)` |
| `src/farmbench/engine/observe.ts#MAX_OBSERVED_OPPORTUNITIES` | yes | yes, module-local (`8`) | `selectObservedOpportunities` (`observe.ts:982,986`) | `source-verified` |
| `src/farmbench/engine/profit-opportunities.ts#assertOpportunityRelevanceCoverage` | yes | yes, exported | module-load call at `profit-opportunities.ts:1042`; unit test | `source-verified`, `test-verified` |
| `src/farmbench/engine/profit-opportunities.ts#opportunityAvailabilityReport` | yes | yes, exported | `observe.ts:1006` (`fullOpportunityReport`) → `profit-levers.ts:45` | `source-verified`, `runtime-probed (seed 1)` |
| `src/farmbench/engine/profit-opportunities.ts#visibleValidatedProfitOpportunities` | yes | yes, exported | `observe-views.ts:7968`; `profit-levers.ts:42` | `source-verified` |
| `src/farmbench/engine/active-domains.ts#activeDomains` | yes | yes, exported | `observe.ts:6029` (`domains` in `buildObservation`); `availableToolsForState` via `hasDomain` | `source-verified`, `runtime-probed (seed 1)` |
| `src/farmbench/tools/registry/observe.ts#get_observation` | yes | registered tool | dispatcher `invokeToolCore`; probe returned `OK` | `runtime-probed (seed 1)` |
| `src/farmbench/tools/registry/profit-levers.ts#get_profit_levers` | yes | registered tool | dispatcher `invokeToolCore`; probe returned `OK` | `runtime-probed (seed 1)` |

## `lat.md` references

| Reference | Resolved | What it promises |
|---|---|---|
| `lat.md/tools.md#Observations` | yes | bounded `opportunities` list "up to eight", descending relevance, catalog tie-break, one persona-critical slot, "so newly active domains rotate into view"; `assertOpportunityRelevanceCoverage` "so no lever is permanently starved" |
| `lat.md/state-model.md#Active domains` | yes | optional enterprises activate from state presence (`livestock`, `apiary`/`bees`, `machinery`, `storage`, `manure`, `aquaculture`) |
| `lat.md/enterprise-economics.md` (Profit opportunity discovery) | yes | `PROFIT_OPPORTUNITIES` / `visibleProfitOpportunities` / `opportunityAvailabilityReport`, exposed via `get_profit_levers`; claims availability report "explains why each is or is not available" |
| `lat.md/simulation.md#Phase clock` | yes | four phases, 10 interactive rounds per phase, reflection window |

## Fixed-seed `--seed 1` probes (observed results)

| Probe | Observed result | Supports |
|---|---|---|
| `get_observation` day 1 | `OK`; 8 opportunities: `sell_cull, poultry, crop, livestock_processing, herd, health, bootstrap_herd, buy_ppe`; domains `farm, livestock, machinery, storage` | stage 1, 4, 5 |
| `get_profit_levers` day 1 | `OK`; 42 `levers`, 63 `opportunityReport` rows; `pond`/`energy`/`postharvest_line` marked `available: true` | stage 1, 5, 6 |
| `manage_bees {action:'establish'}` | `OK`; domains gain `apiary, bees`; slice becomes `sell_cull, bees, poultry, crop, livestock_processing, herd, health, bootstrap_herd` | stage 3, 4, 7 |
| `manage_bees {action:'inspect'}` / `{action:'harvest'}` | inspect `OK`; harvest in morning `VALIDATION_ERROR` (`requiredPhase: evening`); in evening `INSUFFICIENT_INVENTORY` (honeyKg 0) | stage 6 |
| `record_ancillary_income {offFarmHours:10, wageCentsPerHour:2000}` | `OK`, `grossCents: 20000`, `recordedCents: 6000` (phase cap); slice ends with `custom_work` | stage 6, 7 |
| `buy_land {parcelId:'home_place_40'}` | `OK`, `totalCents: 7344000`; critical slot changes to `sell_structure` | stage 6, 7 |
| `build_fish_pond {fieldId:'F-001', acres:40}` | `FIELD_NOT_OWNED` (`enablingTool: buy_land`); after `buy_land`, `INSUFFICIENT_CASH` (16,000,000 required, ~2,660,000 cash; line max 5,000,000) | stage 3, 6 |
| `convert_field_to_energy {technology:'solar', fieldId:'F-001'}` | `INSUFFICIENT_CASH` (36,000,000 required, 10,000,000 cash) | stage 3, 6 |
| Synthetic seed-1 pivot (apiary + aquaculture + diversified + ancillary + postharvest) | domains include `aquaculture`; slice = `sell_power_export, bees, poultry, crop, livestock_processing, postharvest_line, herd, health`; `pond` and `custom_work` absent | stage 4, 5 |
| `buildDayPrompt(session, 1)` default budget | `window.trimmedSections` includes `opportunities`; prompt text does not contain `get_profit_levers` | stage 1, 7 |

## Test verification

- `bun test tests/unit/engine/enh-w43-observation-visibility.test.ts tests/unit/agent-readiness-wave-h.test.ts tests/unit/tools/crew-hint.test.ts -t "opportunity"` → **6 pass, 0 fail** (`test-verified`).
- The full three-file run surfaced 3 failures in unrelated pre-expiry advice-alert tests (not opportunity-rotation; out of scope).
- Static anchor checks: 10/10 anchors resolve; 0 missing; 0 zero-caller; 0 unexported anchors; 4/4 `lat.md` references resolve.

## Known gaps in this verification pass

- No live 365-day dispatcher year; rotation over a full season is inferred from source and the committed reference artifact.
- The committed `docs/reference/scripted-year-baseline.json` records only NAV, profit, harvest counts and state hashes; it contains no opportunity/rotation evidence.
- Synthetic pivot-state activation is used for aquaculture/diversified because seed-1 starting capital cannot buy the land, pond or energy site through the public tools without an infeasible cash outlay.


---

## Implementation verification (2026-12-31)

Re-ran the narrowest checks for the files touched by the fixes. Commands were run from the repo root
with `bun`; probes live under `/tmp/opp-probe/` (not committed).

| Command | Result |
|---|---|
| `bun test tests/unit/engine/activated-domain-coverage.test.ts` | before fix: 13 pass, 1 fail (`aquaculture has a surfaced lever once a pond exists`); after fix: **17 pass, 0 fail** |
| `bun test tests/unit/providers/prompt-observation-parity.test.ts` | **1 pass, 1 fail** — new test "the default budget keeps an opportunity digest and the full-list tool" passes; the pre-existing weather-parity test fails (`windChillC -7` vs `-6`, unrelated to this work) |
| `bun test tests/unit/energy-fixes-export.test.ts` | **6 pass, 1 fail** — new test "the published lease financing is accepted and needs no capital" passes; pre-existing F-02 `powerExportQuoteCents` failure is unrelated |
| `bun test tests/unit/agent-readiness-wave-h.test.ts -t "opportunity"` | **3 pass, 0 fail** (after repairing the stale `record_ancillary_income`/`build_fish_pond` expectations) |
| `bun test tests/unit/engine/enh-w43-observation-visibility.test.ts` | 5 pass, 1 fail — pre-existing `perennial` relevance drift from other in-flight tree changes, not caused by these fixes |
| `bunx biome check <touched .ts files>` | clean for every changed file; remaining findings are pre-existing (`registry.ts:1219` useless ternary, `energy-fixes-export.test.ts:196` shadow, imports) |
| `bunx tsc --noEmit -p tsconfig.json` | no diagnostics emitted |
| `bun run lat-coverage` | pre-existing baseline failures; no new error mentions `tools.md`, `state-model.md`, `enterprise-economics.md` or the touched sources |
| `/tmp/opp-probe/probe.ts` | day-1 observation: `opportunityCount: 58`, `opportunitiesDropped: 50`; slice unchanged (`negotiation, sell_structure, sell_cull, land_auction, machinery_service, auction, poultry, crop`) |
| `/tmp/opp-probe/probe4.ts` | synthetic apiary+pond+ancillary+postharvest+risk pivot: slice `negotiation, sell_structure, sell_cull, pond_care, postharvest_line, agritourism, risk_crop_policy, custom_work` (tail levers now present) |
| `/tmp/opp-probe/probe5.ts` | `buildDayPrompt(session, 1)`: `trimmedSections` includes `opportunities`; prompt text contains `get_profit_levers`, `"opportunities"`, `opportunityCount` |
| `/tmp/opp-probe/probe7.ts` | `convert_field_to_energy {technology:'solar', fieldId:'F-001', financing:'lease'}` → `OK`, `capitalCents: 0`; slice rotates to include `agritourism` and `sell_power_export` |
| `/tmp/opp-probe/probe8.ts` | `sampleOpportunityRotation`/`opportunityRotationSummary` emit `{sampledDays: 1, distinctOpportunityIds: [...8], distinctDomains: [...4], maxOpportunitiesDropped: 50}` |

### Notes

- No golden/reference artifact was regenerated. `docs/reference/scripted-year-baseline.json` predates
  the optional `opportunityRotation` field; the schema keeps it optional, and
  `scripts/check-reference-year.ts` compares only the pre-existing attempt fields, so comparability
  is unchanged.
- The aquaculture pivot on seed 1 remains capital-gated (16,000,000 cents for the 40-acre field);
  that is a balance fact, not a wiring defect.
