# Prompt: field history and rotation memory (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: a field's `fieldHistory` and rotation memory (the bounded last-four-season crop record, including per-zone histories)**. The question is whether **one field's memory** is simulated end to end: how a harvest writes a history entry, how `rotationAcceptance` and `rotationDiversityIndex` turn sequence into a yield/quality penalty or credit, how the continuous-corn penalty and legume credit reach the next stand, how per-zone histories are merged, and how the memory persists across a tick, a phase and a year boundary.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/land-water.md` — Parcels and ownership; Leases; Drainage; Crop history and rotation; Irrigation timing; Farm utilities.
- `lat.md/crops.md`, `lat.md/engine-support.md` — Soil texture, field capacity, zones and spatial readers.
- `lat.md/scoring.md`, `lat.md/finance.md`, `lat.md/finance-night.md` — Land NAV, mortgages, rent settlement and Night posting.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — Exposed land, lease and auction tools.
- `lat.md/core-primitives.md`, `lat.md/state-model.md`, `lat.md/invariants.md`, `lat.md/simulation.md` — State, observations and settlement.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete 365-day operational loop for field history and rotation memory is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season on a field whose past crops are recorded. Choose and record a fixed seed, ruleset, opening scenario and horizon. The agent reads the history, plans a rotation that avoids consecutive penalties, verifies the next crop inherits the right nitrogen and quality credit, and checks that history survives into a second season. Field history is durable state, not a rotation strategy document.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for field history and rotation memory

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these land parcel-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, catalog and discovery.** This entity is a field's `fieldHistory`/`zoneHistories` state (bounded to the last four seasons), not a purchasable parcel. Verify `withFieldHistory` appends a dated harvest entry, `cropHistorySequence`/`yearsSinceHistoryCrop` read it, and that `get_field_status` exposes the rotation memory and its quality consequence. Check that the history is keyed by field and zone id rather than by a caller-supplied label.

2. **History write and bounding.** Verify `withFieldAndZoneHistory`/`withZonedHistory` record a crop at harvest, that `mergeFieldZoneHistoriesToField` rolls per-zone histories up without duplication, and that a fifth season drops the oldest entry (`MAX` four seasons) rather than growing without bound.

3. **Lease terms and renewal.** Verify `createLeaseAgreement`, `LEASE_NOTICE_DAY = 185`, `LEASE_INSTALLMENT_DAYS = [1,215]`, `leaseRentDueToday`, `splitLeaseRent`, `flexLeaseRentCents`, `cropShareSettlement`/`settleDueCropShare`, `leaseStructureSettlement` and `renewLeasesOnNoticeDay` run at the right day. Check a missed notice is a real deadline loss with an actionable renegotiation path (`request_rent_renegotiation`, `renegotiateLeaseRent`, 14-day expiry) rather than silent renewal.

4. **Soil state and quality.** Verify `createSoil`, `SOIL_NITROGEN_BASELINES`, `SOIL_TEXTURES`, `fieldCapacityMmForTexture`, `wiltingPointMmForTexture`, `phQualityFactor`, `nutrientSufficiency`, `applyLime` and `nutrientMassBalance` reach biological yield, and that `scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE = 8_000` with its 0.5–1.1 clamp and compaction/deep/stone write-downs is a live NAV adjustment for per field ground.

5. **Field condition and trafficability.** Best is a dry, trafficable, well-drained field; worst is waterlogged above `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85`, crusted, compacted or stony. Verify `isTrafficable`/`soilTrafficabilityReason`, `waterStress` (the live `soil.ts` path), `updateSoilWithFlux`, `erosionLossKgHaPerYear`, `phosphorusPotassiumRunoffKgHa` and the frost-pocket/hail microclimate are read before work is committed and published in `get_field_status`.

6. **Crop history and rotation memory.** Verify `withFieldHistory` (last 4 seasons), `cropHistorySequence`, `yearsSinceHistoryCrop`, `rotationAcceptance` (0.12·gap interval, 0.04/yr consecutive capped 0.15, floor 0.7), `rotationDiversityIndex`, `plantingRotationQuality` and `ROTATION_INTERVAL_YEARS` persist across seasons and actually change the next crop. Confirm repeated corn on the field's history is penalised and a legume/alfalfa/cover crop returns a real nitrogen and quality credit.

7. **Spatial zones and per-zone truth.** Verify `assertFieldZones`, `FIELD_ZONES_MIN = 1`/`FIELD_ZONES_MAX = 6`, `ZONE_YIELD_POTENTIAL_MIN = 0`/`MAX = 200`, `ZONE_ACRES_TOLERANCE = 0.01`, `buildFieldZonesFromSamples`/`buildFieldZonesFromPlan`, `rollupZoneScalars`, `fieldZonesYieldFactor`, `zoneHistories` and `realism/zone-nav.ts#zoneCropValues` are committed to state and observable through `realism/zone-observation.ts#zoneBriefingAlerts` under `realism_v1`, and that absent zone keys stay bit-identical under `standard`.

8. **Drainage and water interaction.** Verify `installTile`/`DEFAULT_TILE_SYSTEM` (15 m spacing, 1.1 m depth, 12 mm/day, 95,000¢/acre), `tileDrainageForSoilWater`, `drainedWaterloggingFactor` (WFPS 0.55–0.8), `drainageTrafficabilityGain` (cap 0.25), `tileBlowoutProbability`, `applyTileBlowout`/`repairTileBlowout` (8% of install) and `drainageNightEffects` change the the field's history persisted water state, and that a failed outlet or blowout is visible and repairable.

9. **Rotation-aware planning.** Verify `plantingRotationQuality`, `rotationDiversityIndex` and `rotationAcceptance` are read before a planting work order is accepted, that a too-short interval or a consecutive susceptible crop is refused or penalised by the published factors, and that the agent can see the history-driven penalty in `get_field_status` before committing.

10. **Observation and alerts.** Verify `get_field_status`, `get_land_auctions`, `buildObservation`, `MAX_OBSERVED_NOTICES`, `NEAR_TERM_DEADLINE_DAYS`, lease-notice alerts and `zoneBriefingAlerts` disclose the bounded four-season crop memory, the next enabling tool and the deadline; a hidden notice or a deadline the agent cannot see is a finding.

11. **History durability and invariants.** Verify `mergeFieldZoneHistoriesToField` keeps zone and field history consistent, `withFieldAndZoneHistory` records one entry per harvest without duplication, and `assertStateInvariants` rejects an out-of-order or duplicated history entry. A history that changes only a report is a finding.

12. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day rotation on one field through the continuous-corn penalty, legume credit and diversity bonus against the harvested lots and sales, repeat a second season to prove the four-season memory persists and drops the oldest entry, and report technical support and economics separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/catalog/data/parcels.json`, `src/farmbench/engine/state/land-state.ts#LandParcelState`, `src/farmbench/engine/state/field-state.ts#FieldState` — that the field's history loads once with its acres, soil class, tenure and rent.
- `src/farmbench/engine/parcel-transfers.ts#parcelClosingCostsCents`, `#parcelCostBasisCents`, `#parcelCapitalGainCents`, `#parcelSaleQuoteCents`, `#parcelSaleNetCashCents`, `src/farmbench/tools/registry/leases.ts` — that buy/sell economics are state-derived and settle once.
- `src/farmbench/engine/lease-engine.ts#createLeaseAgreement`, `#LEASE_NOTICE_DAY`, `#LEASE_INSTALLMENT_DAYS`, `#flexLeaseRentCents`, `#renewLeasesOnNoticeDay`, `#settleLeaseAuction`, `src/farmbench/engine/leases.ts` — that lease timing and renewal are live and non-destructive on failure.
- `src/farmbench/engine/soil.ts#createSoil`, `#SOIL_NITROGEN_BASELINES`, `#isTrafficable`, `#updateSoilWithFlux`, `src/farmbench/engine/field-history.ts#withFieldHistory`, `#rotationAcceptance`, `src/farmbench/engine/field-zones.ts#assertFieldZones`, `#fieldZonesYieldFactor` — that soil, history and zone state reach yield and persist.
- `src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater`, `#drainedWaterloggingFactor`, `#drainageNightEffects`, `src/farmbench/engine/scoring.ts#computeNav`, `#computeDetailedNav`, `#SOIL_QUALITY_CENTS_PER_ACRE`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that drainage and land value survive the tick and year boundary.

## 5. Scope guardrails

Keep scope on the single the field's history and the state that makes its ownership and productivity real: soil, history, zones, drainage, lease and sale. Audit crops, machinery, contractors and finance only where a land action directly depends on them. Note that `parcel-transfers.ts#drainageAssessmentCents`, `#seedProductionContractCents` and `#practicePremiumCentsPerAcre`, and `lease-engine.ts#leaseEarlyTerminationCents`/`#leaseImprovementCompensationCents` have advisory quote callers only, while `leases.ts#cropShareSettlementCents` is consumed by the crop-share settlement flow — proving or disproving a production path for them is part of the audit. A doc claiming a helper is advisory-only but source showing a live caller (or vice versa) is a finding.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/land/field-rotation-history/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.
Source-current note: `request_rent_renegotiation` stores requests as `pending` with a 14-day deadline; `lease-engine.ts#expireRentRenegotiations` transitions pending to expired (live via `financial-lifecycle.ts`), and `leases.ts#leaseNoticeRequiredDay`/`#missedNoticeRecurrenceDay` are live helpers called by `lease-engine.ts` for notice-day renewal and missed-notice rollover. Do not record these as dead or advisory-only.

## Current implementation notes (post-remediation)

- Re-derived from current source; dated audit IDs are cross-checked against today's `src/` and not re-reported as open.
- New: `src/farmbench/engine/phenology.ts#stageForStandGdd` and `src/farmbench/engine/weather.ts#cropCoefficient` are current stand-development authorities.
- Changed files: `src/farmbench/engine/water-rights.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/crop-zones.ts`, `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/tools/registry/water.ts`, `src/farmbench/tools/registry/observability.ts`, `src/farmbench/tools/registry/leases.ts`.
- Resolved in audit: formerly dead land-rights/crop-share/lease helpers now have production callers; lease notice/renewal/renegotiation is live; field and auction reads publish soil class and parcel features; capital gain is a bounded revaluation; financed purchase enforces the LTV minimum down payment; zoned stands reach NAV and quality.
- Resolved in audit: formerly dead land helpers are live; lease chain live; soil/features/history in status reads; zoned fields in NAV; field-history invariant live; per-zone mirror exists at zone creation.
- Verified present: `src/farmbench/engine/field-history.ts#zonedRotationPenaltyFactor` and `zoneBriefingAlerts` are live.
- Remaining caveat: FH-01 the consecutive-crop penalty is applied twice (`refinedRotationQualityFactor` x `zonedRotationPenaltyFactor`); F-04 and F-06 are resolved (zoned harvest mirrors `field.zoneHistories`, and the invariant now checks zone-series order, dedup and cap).
- Preserve the stages and deliverables above unchanged; use these citations when re-auditing current behavior.
