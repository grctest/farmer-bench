# Core plans of attack

> Synthesis of the 738 deep FarmBench audits (all source-only; runtime not re-probed) into 20 context-sized, parallel-safe work plans. Start with [`00-coordination-and-deferral-protocol.md`](00-coordination-and-deferral-protocol.md) before touching anything.

## What this folder is

Each document below is a **plan of attack**: a bundle of related audits condensed into work packages (WP) with evidence references, root causes, fix sketches, acceptance tests (positive and negative), priorities and coordination notes. The bundles are chosen so that one sub-agent session can load one document and work with a coherent slice of the engine in context - grouping by the files and authorities a change touches, not by the arbitrary numbering of the audit prompts.

All 20 plans together cover **737 unique audit result sets** (one duplicate folder deduped) from the seven prompt families re-run on 2026-12-12/13: consequences, environmental, extra, entity/plan, sales, scenario and testing.

## Provenance

| Stage | Artifact |
|---|---|
| Audits | `prompt_results/**` - 738 re-run result folders (source-only; no runtime probes) |
| Extraction | `core_plans/_work/findings_index.jsonl` - 5,068 normalized finding headings (severity, id, title) |
| Compression | `core_plans/_work/digests/` - 52 digests, one per audit chunk, each merging duplicate defects across audits into clusters |
| Synthesis | this folder - 20 plans + coordination protocol |

The digests itemise roughly 8,000 finding entries in total; the difference from the 5,068 normalized headings is cross-audit repeats (one defect reported by many audits) and section-level entries. Every plan merges duplicates so one underlying defect appears once.

## The plans

| # | Plan | Digests (audits) | Primary areas |
|---|---|---|---|
| 00 | [Coordination and deferral protocol](00-coordination-and-deferral-protocol.md) | - | Claims, deferral, session rules |
| 01 | [Machinery, equipment and repair](01-machinery-equipment-and-repair.md) | C01-C04 (56) | machinery, machinery-repair, scoring, storage-logistics |
| 02 | [Livestock, husbandry, health and waste](02-livestock-health-husbandry-and-waste.md) | C05, C06, C10 (26) | livestock-husbandry/health, housing-grazing, manure-management |
| 03 | [Pests, diseases, weeds and wildlife](03-pests-diseases-weeds-and-wildlife.md) | C07-C09 (21) | pests, agronomy, beneficials, wildlife, predation |
| 04 | [Crops, agronomy, harvest and field history](04-crops-agronomy-and-field-operations.md) | C11, C12 (40) | crop-completion, crop-zones, agronomy, field-history, nutrient-demand |
| 05 | [Labour, workers, contractors and advisors](05-labour-workers-and-contractors.md) | C13-C16 (49) | labour-system, contractor-capacity, consultation, markets |
| 06 | [Finance, credit, insurance and programs](06-finance-credit-insurance-and-programs.md) | C17, C18 (20) | finance, lender, credit, insurance, programs, scoring |
| 07 | [Cross-system seams, sensors and contracts](07-cross-system-seams-sensors-and-contracts.md) | C19, C46 (24) | observe, facade, sensor-content, markets, food-safety |
| 08 | [Certification and competitor arena](08-certification-and-competitor-arena.md) | C20 (10) | certification, competitor-arena, contractor-capacity |
| 09 | [Infrastructure, energy and automation](09-infrastructure-energy-and-automation.md) | C21 (25) | infrastructure-assets, automation, power-system, storage-logistics |
| 10 | [Processing lines, perennials and inputs](10-processing-perennials-and-inputs.md) | C22 (24) | value-added-processing, perennial-blocks, input-market |
| 11 | [Spatial grid, observation and facade](11-spatial-grid-observation-and-facade.md) | C23, C24 (29) | spatial grid, observe, alerts/prompt |
| 12 | [Information, advisors and session fidelity](12-information-advisors-and-session-fidelity.md) | C25 (16) | info-sensors/info-network, stance, perturbation, observability |
| 13 | [Validity, release evidence and scoring](13-validity-release-evidence-and-scoring.md) | C26 (17) | validity gates, publication, calibration, scoring hash |
| 14 | [Integrity, state and persistence](14-integrity-state-and-persistence.md) | C27 (15) | invariants, ledger, ids, migrations, replay, snapshots |
| 15 | [Operations clock, capacity and interaction](15-operations-clock-capacity-and-interaction.md) | C28, C29 (27) | scheduler, clock, capacity, domains, fuel |
| 16 | [Environmental hazards and weather mechanics](16-environmental-hazards-and-weather-mechanics.md) | C30-C33 (75) | weather, crops, livestock, apiary, water, storage |
| 17 | [Sales outlets, settlement and market mechanics](17-sales-outlets-and-markets.md) | C34-C36b (72) | markets, elevator, contracts, insurance, energy |
| 18 | [Scenario balance and economic viability](18-scenario-balance-and-economic-viability.md) | C37a-C42 (116) | cross-persona balance, horizon policy, routing table |
| 19 | [Testing probes and harness integrity](19-testing-probes-and-harness-integrity.md) | C43-C45 (58) | invariant hub, replay, persistence, RNG, evidence |
| 20 | [Land, water rights and irrigation](20-land-water-rights-and-irrigation.md) | C47 (17) | water-rights, leases, scoring, crop-completion |

## The highest-leverage P0s

These appear across many plans and many audits; fixing the shared function closes dozens of findings at once:

- **Zoned-path parity** (plan 04 WP-C01) - zones are on by default, yet zoned planting skips soil class, seedbed and down-force, zoned growth skips every quality channel, and zoned harvest omits pollination, sclerotinia, shatter and bee hazard.
- **Resale/NAV single basis** (plan 01 WP-M01) - opening assets are stamped above their sale quote, used purchases book at half, service raises NAV beyond cost.
- **One lot-outlet gate** (plans 17 WP-S04, 06 WP-F01, 07 WP-S01) - pledged, held or unsound lots can leave the farm through alternate outlets, and `sell_spot` can guard one lot while settling another.
- **Pound/cwt/tonne unit authority** (plan 04 WP-C04) - grain handling assumes bushels while several crops are minted in lb/cwt/t; the failed-lot discount zeroes pound lots.
- **Provider schema family** (plans 15 WP-Z02, 02 WP-L12, 10 WP-P06, 09 WP-I08) - description-derived schemas hide handler arguments, so native callers cannot use advertised capabilities.
- **Land-enterprise payment mint** (plans 17 WP-S06 / 20 WP-LW01) - enroll → terminate → re-enroll nets 80% per cycle.
- **Invariant hub raw seams and finite checks** (plan 14 WP-Q03/Q05/Q08, plan 19 WP-T04).
- **Paired fixed-seed lenses** (plans 18 WP-SC02, 16 WP-EN12) - without them no persona's economic claim is measurable.

## How to use a plan

1. Read `00-coordination-and-deferral-protocol.md`.
2. Pick a plan by module (each plan header lists its `CORE_BACKLOG modules in scope`), by persona (plan 18 §5 routing table) or by severity (P0s are marked in every WP).
3. Check contention signals (LEDGER status, CORE_BACKLOG claims, `git status`, recent mtimes) before starting a WP; **defer contended items to the back of your queue**.
4. For large plans (01, 04, 05, 16, 17, 18) take one row of the "Suggested session split" table.
5. Land each WP with its targeted tests; never run the full suite or check chain.

## Relationship to the existing backlog documents

- `gameplay_ux_reports/CORE_BACKLOG.json` is the owner-facing decision record built from the 326 gameplay UX reports: 1,128 clustered items, 13 decision packets (all decided 2026-12-11), with catalog-decision items resolved by delegation. A plan WP that touches a decided packet should follow the decision and record any change in the packet.
- `core_proposals/01..09` group the 603 engine-change items into themed proposals. Every plan header links the matching proposal; use the proposal for the backlog's framing and this folder for the audit-level evidence and work packages.
- This folder does not replace either: it routes them. When a plan and a proposal disagree, the plan's audit evidence is newer - but the owner decision still governs catalog values.

## Maintenance

- These documents describe the current implemented state as found by the latest audit run. Keep them a focused snapshot, not a changelog.
- After a source change or a fresh audit run: regenerate the affected audit results, then the digest for its chunk (`_work/DIGEST_INSTRUCTIONS.md`), then update the owning plan's WP status and evidence.
- The routing tables in plans 18 and 19 and the duplication check in `00` §2.3 are the guard against two plans owning one defect.
