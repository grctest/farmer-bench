# Verification — `neighbour-orchard` (Orchard Ridge)

## Persona and evidence discipline

- Fixed seed recorded: `farmbench-audit-neighbour-orchard-2026-12-18`.
- Ruleset: `standard`; opening: default home-place farm; horizon: 365 crop-year days (1,460 ticks).
- All material claims are labelled **source-verified** (current file/symbol) or **committed-artifact** where a published constant/table is cited. There is **no runtime-probed** claim in this report.
- Source only: no fixed-seed dispatcher probe was authorized, so runtime behavior was **not re-probed**. Dispatcher success/failure paths are inferred from current code, not observed.
- Not run: `bun test`, the full check chain, a live model provider, or any test harness. Prior files in this folder and the `NF-*`/`NO-*` IDs in `core_plans/_work/findings_index.jsonl` were used only as historical leads; current status was re-derived from the tree.

## Design documents read (non-test `lat.md/*.md`, README, CHANGELOG)

`lat.md/community-welfare.md`, `lat.md/land-water.md`, `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, root `README.md`, `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` were excluded; `plans/` and `deferred/` were not used to establish status.

## Symbol resolution ledger (all source-verified in current tree)

| Prompt symbol | Current file | Result |
|---|---|---|
| neighbours catalog | `src/farmbench/catalog/data/community/neighbours.json` | exact row: id `neighbour-orchard`, name `Orchard Ridge`, kind `farm`, acres 45, crop `pumpkin`, 1.2 km east, `sensitive_crop: true`, `water_body: false`, standing 50 |
| landlords catalog | `src/farmbench/catalog/data/community/landlords.json` | `landlord-hansen` only (named lessor, distinct from this stakeholder) |
| `COUNTERPARTY` | `src/farmbench/engine/reputation.ts#16` | no static neighbour key; neighbour reputation is the dynamic `neighbour:<id>` key |
| `DEFAULT_REPUTATION_SCORE` | `reputation.ts#65` (= 50) | confirmed |
| `reputationBand`, `reputationPriceMultiplier`, `reputationTermsMultiplier`, `adjustReputation` | `reputation.ts#93`, `#103`, `#109`, `#196` | confirmed; baked prices/terms, persisted score, clamp 0..100 |
| `recordCommunityReputation` | `reputation.ts#444` | writes `neighbour:<id>` via `adjustReputation` |
| `landlordReputationKey` | `reputation.ts#161` | resolves active agreement's `landlordId`; live in `scenario.ts`, `scoring.ts`, community `negotiate_lease` |
| `recordWelfareReputation`, `recordViolationReputation` | `reputation.ts#423`, `#277` | processor/regulator paths, live, out of direct orchard scope |
| `community.ts` standing/multiplier/complaint helpers | `community.ts#86`, `#133`, `#144`, `#152`, `#191`, `#550`, `#788`, `#981`, `#1037`, `#1070`, `#1104`, `#1148` | all present with live callers |
| `driftExposureForPlacement`, `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `DRIFT_KIND_MAX_DISTANCE_KM`, `neighbourWithinDriftDistance` | `apiary-quality.ts#866`, `certifications.ts#371`, `community.ts#864`, `#875` | new/renamed symbols from remediation all present |
| `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `PLACEHOLDER_TOOL_NAMES` | `tools/registry.ts#844`, `#968`, `#1157`, `#1054`, `#1136` | one canonical registry; duplicate name throws at `#912`; placeholders excluded from provider view |
| `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool(Core)` | `runner/tool-validation.ts`, `tools/registry-types.ts#354`, `runner/dispatcher.ts#1084`, `#1361`–`#1362` | normalization before validation at invoke boundary |
| `communityToolEntries` | `tools/registry/community.ts#419` | `get_reputation` (83), `get_community` (84), `deliver_to_coop` (84.5), `trade_with_neighbour` (85), `share_equipment` (86), `return_equipment` (86.5), `donate` (87), `file_complaint` (88), `negotiate_lease` (89), `respond_to_complaint` (90), `get_drift_risk` (91) |
| `buildObservation` | `engine/observe.ts`, `observe-views.ts#2150`–`#2184` | publishes `community` (chain/band) and per-neighbour `standing`, `distanceKm`, `bearing`, `sensitiveCrop` |
| `runTick` | `engine/tick.ts#83`–`#119` | advances phase, runs systems, `assertStateInvariants` each tick |
| `assertStateInvariants` | `engine/state/invariants.ts#127` | calls `assertCommunity`, `assertCommunityEquipmentLoans`, `assertFoodBankIntake`, `assertReputation` (~191–194) |
| `scoreFarmRun`, `environmentalQualityBreakdown` | `engine/scoring.ts#1291`, `#569` | neighbour standing priced at 400c/point around neutral 50, donated points neutralized (~629–653) |

## Stakeholder-specific stage map (prompt section 3 → gate documents)

| # | Stakeholder stage | Covered in | Verdict |
|---|---|---|---|
| 1 | Identity and catalog | [01-exposed.md](01-exposed.md) | Pass (catalog row exact; graph key `neighbour:neighbour-orchard` seeded) |
| 2 | Discovery and interaction | [02-reachable.md](02-reachable.md) | Pass (`get_community`/`get_reputation` + `trade_with_neighbour`, `share_equipment`, `file_complaint`, `respond_to_complaint`) |
| 3 | Standing and effect | [03-executed.md](03-executed.md) | Partial — `NO-M1`, `NO-M2` |
| 4 | Spatial and setback interaction | [04-effective.md](04-effective.md) | Partial — `NO-M2`, `NO-M4`; water setback belongs to `neighbour-creek`, not orchard |
| 5 | Reputation consequences | [05-observable-recoverable.md](05-observable-recoverable.md) | Partial — `NO-M3`, `NO-L1`, `NO-L2` |
| 6 | Observation and alerts | [05-observable-recoverable.md](05-observable-recoverable.md) | Partial — observation is live, reporting defects above |
| 7 | Failure modes and recovery | [06-settled-durable.md](06-settled-durable.md) | Pass with caveats — specific codes/rollback for trade, complaint, donation; lend/return guards fail open (`NO-M1`) |
| 8 | Profit, invariants, repeatability | [07-repeatable-economical.md](07-repeatable-economical.md) | Partial; economics not established, no runtime probe |

## Evidence-class rules applied

- **source-verified** — derived by reading current source/docs (the large majority of this report).
- **committed-artifact** — published tables/constants actually present in the tree (`neighbours.json`, `COUNTERPARTY`, `SPRAY_DRIFT_RISK_TOLERANCE`, scoring constants).
- **runtime-probed** — none; no probe was authorized.
- **historical** — prior report and `NO-*`/`NF-*` index entries only; used to choose probes, never to assert current status.

A source-derived impossibility is reported where it applies (e.g. a lend/return cycle can be repeated without bound because only duplicate *open* loans are rejected), but this audit does **not** claim that a dispatcher invocation succeeded or that a 365-day run reached terminal state.
