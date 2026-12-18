# Agent-readiness v6 audit - greenhouse / protected high-value crop farmer

**Scenario:** `prompts/scenario-prompts/07-greenhouse-specialty-crop-farmer.md`
**Audited:** 2026-12-18, source-only (no tests, no dispatcher probe, no live provider).
**Evidence classes used:** `source-verified` (current source read in this audit), `committed-artifact` (catalog JSON, committed docs, committed tests and reference artifacts). No `runtime-probed` claim is made anywhere in this report, and no `historical` claim is carried from an earlier report: every status below was re-derived from current source.

> The run-instructions file referenced by the spawning task (`/tmp/opencode/audit-run-instructions.md`) was not present on this machine. The audit was executed from the scenario prompt itself, which carries the full instruction set, plus the report conventions of the existing v6 reports.

## Overall verdict: Partially functional

The protected-cultivation, nursery and post-harvest tools are registered exactly once, are reachable in the right phases, run real Night passes on owner-only farms, and settle through the balanced ledger. But the loop is not ready end-to-end for this persona:

- the exported provider schema for `manage_greenhouse` omits `fieldId`, so enable/climate/scout/beneficials/service cannot be expressed by a schema-conforming tool call; `sell_direct` and `sell_spot` similarly omit the crop/quantity/lot arguments their handlers require;
- `plant_transplants` is unusable: the 20% population floor needs more cells than the hard 20,000-cell batch cap on the 40-acre opening field and on either 20-acre opening zone, and dry bean needs more than 20,000 cells even for one acre;
- the advertised protected yield multiplier (1.06-1.35) is clamped into `[0,1]`, and `seasonExtensionDays` has no caller;
- under-cover biological control is incompatible with every crop this persona grows, while the sticky-card alert still points at it;
- the post-harvest line books a premium into inventory/income that no non-finished sale outlet will pay in cash, while its capital has no supported exit;
- `settle_specialty_contract` skips the graded-lot, flower-cooling, food-safety and reservation gates that `sell_direct`/`sell_spot` enforce;
- certification premiums are prorated by `acres / sale units`, comparing acres with bunches or pounds.

### Technical support: Partially functional

| Stage | Verdict |
| --- | --- |
| 1. Orientation | Partially functional |
| 2. Capital and setup | Partially functional |
| 3. Transplants | Not functional |
| 4. Planting and tending | Partially functional |
| 5. Harvest and post-harvest | Partially functional |
| 6. Sale and profit | Partially functional |

### Economic result: Not established

- No fixed-seed 365-day protected-cultivation run was executed (source-only audit), and no committed protected-cultivation margin artifact exists.
- The only committed 365-day anchor is the generic scripted baseline (`docs/reference/scripted-year-baseline.json`): opening NAV 35,110,638 cents and terminal NAV 12,064,668 / 7,602,436 / 18,512,657 cents on seeds 1/2/3 (profits -23,045,970 / -27,508,202 / -16,597,981; all `profitable: false`, all with `harvestedCropLots: 0`). It exercises no protected enterprise and is not this persona's profitability.
- Committed flower counterfactuals are one-day paired deltas on seed 3, not season margins: `62-flower-specialty-contract-farmer` +11,948 cash cents, `63-flower-grade-premium-farmer` +8,947, `60-flower-cull-compost-farmer` +15,960, `61-flower-bouquet-value-added-farmer` +5,946, `64-flower-holiday-demand-farmer` +4,946.
- Unit arithmetic is mixed: the greenhouse is a recoverable asset (6,000,000 cents capital, ~5,805,000 cents net resale after 3% commission and 15,000 transport) and flower gross values are large at catalog ceilings, but the climate/energy bill is 620,500 cents/year at the cheapest always-on combination (flat 900 + closed 800 per night), the flower cooler adds ~624,150 cents/year plus 400,000 capital, and the post-harvest premium is not cash-realizable while its labour cost often exceeds the premium. Only a fixed-seed run can establish the margin.

## Persona configuration recorded for this audit

No runtime was executed; the configuration below is what a future fixed-seed probe should replay.

| Setting | Value |
| --- | --- |
| Seed | `gh-persona-7` (fixed, recorded) |
| Ruleset | `realism_v1` (the only ruleset `resolveRunConfig` resolves) |
| Opening scenario | canonical `standard` opening (`home_place_40`, field `F-001`, 40 acres, 10,000,000 cents cash, 5,000,000-cent operating line) |
| Horizon | 365 days / 1,460 ticks (one crop year) |
| Difficulty / observability | standard / full, perturbation `baseline`, stance `pragmatist` |
| Runtime status | **not re-probed** - no `runtime-probed` claims appear in this report |

## Document index

| Document | Stage | Stage verdict |
| --- | --- | --- |
| `01-orientation.md` | Discovery of the protected enterprise, climate, sticky cards, transplants, line capacity, next tool | Partially functional |
| `02-capital-setup.md` | Structure build, climate enable/mode, NAV, frost buffer, Night energy, fault recovery | Partially functional |
| `03-transplants.md` | Raise / plant nursery batches, compatibility, dating, one-time consumption, establishment bonus | Not functional |
| `04-planting-tending.md` | Normal planting, scouting, beneficials, spray label/REI, weather windows | Partially functional |
| `05-harvest-postharvest.md` | Harvest, wash/pack/cool/grade line, capacity, trim, graded lots, storage, premium | Partially functional |
| `06-sale-profit.md` | Direct/spot/specialty/forward outlets, gates, receivables, capital repayment, repeat cycle | Partially functional |
| `findings-and-fixes.md` | Ranked findings with exact fixes and positive/negative regression scenarios | 27 findings |
| `verification.md` | Sources read, symbols re-derived, constraints, what would falsify this report | - |

## Top findings

| Id | Severity | Summary |
| --- | --- | --- |
| GHV6-01 | High | Provider mutation schemas drop required handler args: `manage_greenhouse` has no `fieldId` (nor `setpointC`/`targetHumidityPct`), `sell_direct` no `crop`/`quantity`/`lotId`, `sell_spot` no `quantity`/`lotId`, `sign_marketing_contract` no `buyer`/`qty`. |
| GHV6-02 | High | `plant_transplants` cannot succeed: the 20% population floor needs 42,000+ cells for pumpkin on 40 acres (21,000 on a 20-acre zone) against a 20,000-cell cap; dry bean needs 21,000 cells for one acre. |
| GHV6-03 | High | `manage_greenhouse action=beneficials` and `release_beneficials` are incompatible with every persona crop (targets exist only for corn/soybean pests), yet the sticky alert recommends beneficials. |
| GHV6-04 | High | `protectedYieldFactor` (advertised 1.06-1.35) is clamped into the `[0,1]` physical-quality channel, and `seasonExtensionDays` (20-90) has no caller; status still publishes both. |
| GHV6-05 | High | Protected-structure effects (yield factor, frost buffer, disease) apply to the whole field while the price and status are for 1 covered acre. |
| GHV6-06 | Critical | The post-harvest premium posts to inventory/other income, but every non-finished outlet caps payable at the market quote; wash/pack on flowers mints NAV at an 18% premium against a 25-cent/kg cost. |
| GHV6-07 | High | Post-harvest line capital is locked forever: `sell_structure` names `decommission_postharvest_line`/`decommission_processing_line`, but neither tool is registered. |
| GHV6-08 | High | `settle_specialty_contract` bypasses the graded-lot expiry/withdrawal gate, flower cooler gate, food-safety lot holds, reservations and the contract delivery window enforced elsewhere. |
| GHV6-09 | High | Certification premium is `premium_pct × min(1, acres / sale units)`, so a 40-acre local-CSA sale of 2,400 bunches pays 0.2% instead of 12%. |
| GHV6-10 | Medium | Direct-channel premiums are computed on the market quote but settlement caps payable at lot book value; flower lot value is at or below the base quote, so the 18% florist premium never pays. |

The remaining findings (GHV6-11 through GHV6-27) are Medium/Low; see `findings-and-fixes.md`.

## Method

1. Read every non-test Markdown file directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`) plus root `README.md` and `CHANGELOG.md`.
2. Re-derived the protected-cultivation loop from current source, starting at `TOOL_REGISTRY`, then `availableToolsForState`, `exportToolSchemas`, `validateToolArgs`/`normalizeToolArgKeys`, `invokeTool`, and following each handler into the engine, the scheduler/Night passes, observation, ledger and scoring.
3. Searched for callers of every named helper; a helper, constant or state field with no live caller is reported as an unimplemented loop, not as evidence.
4. Recorded exact file/symbol evidence and an evidence class for every material claim.
5. Did not run `bun test`, the full check chain or a live provider; did not modify source, tests, catalogs, configuration or `lat.md`.
