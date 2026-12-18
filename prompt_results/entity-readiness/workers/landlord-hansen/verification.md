# Verification — `landlord-hansen`

## Persona, seed, ruleset, horizon

| Field | Value |
|---|---|
| Seed | `farmerbench-lh-audit-2026-12-18-fixed` (chosen for this audit; no committed run replayed) |
| Ruleset | `standard` |
| Opening scenario | default home-place farm: single `starting_lease` parcel `home_place_40` (40 acres, `catalog/data/parcels.json:8-16`), `landlordId: landlord-hansen`, catalog 22,500 c/ac adjusted by `STARTING_LEASE_ANNUAL_RENT_FACTOR = 0.12` → 108,000 c/yr in two 54,000 c installments |
| Horizon | 365 crop days / 1,460 ticks / four phases per day |

## What was checked

- Read the permitted design docs first: all non-test Markdown directly under `lat.md/` (focus: `community-welfare.md`, `land-water.md`, `marketing-channels.md`, `compliance-trade.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`), plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish status.
- Resolved every prompt-named symbol against the current tree: `catalog/data/community/neighbours.json`, `catalog/data/community/landlords.json`, `reputation.ts#COUNTERPARTY`, `#DEFAULT_REPUTATION_SCORE`, `#reputationBand`, `#reputationPriceMultiplier`, `#reputationTermsMultiplier`, `#adjustReputation`, `#recordCommunityReputation`, `#landlordReputationKey`, `#regulatorStandingView`, `observe.ts#buildObservation`, `tick.ts#runTick`, `scoring.ts#scoreFarmRun`/`#environmentalQualityBreakdown`, `state/invariants.ts#assertStateInvariants`/`#assertReputation` (hub-delegated).
- Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` phase index → `validateToolArgs`/`normalizeToolArgKeys` → handler → engine mutation → Night caller (`finance-system.ts:168/183`, `lending-night.ts:131`, `obligations-night.ts:393/401`) → observation → ledger/NAV → invariants/snapshot reload.
- Searched callers of each named helper; confirmed `expireRentRenegotiationsForState`, `renewLeasesOnNoticeDay`, `leaseRentNight`, `assertReputation`, `assertStandingReloadRoundTrip` are live; confirmed `landlordReputationKey` is used by all current landlord standing writers.
- Re-verified the three caveats in the prompt's "Remaining caveat" paragraph (LH-H1, LH-M1, LH-L1) and added two new schema/observation findings (LH-C1, LH-L2).

## Method note on schema reflection

To confirm the generated schema exactly, a **read-only** module import was executed (`bun -e` calling `exportToolSchemas()` and `findTool()`; no dispatcher invocation, no `runTick`, no state mutation, no model/provider call). This established that `decide_rent_renegotiation` exposes only `action, verb, dry_run` in its provider schema and that `decision`/`answer` are absent from both provider and dispatch schemas. Consistent with the operator constraints, this is reported as **source-verified** (static schema derivation from current source), not as `runtime-probed` behavior.

## Evidence-class ledger

| Class | Used for |
|---|---|
| `source-verified` | All current file/symbol claims, arithmetic (rent 108,000c; NAV 400c/point; fair-rent band; rent-down/standing-up ratchet), call graphs, generated schema reflection |
| `committed-artifact` | `landlords.json` (`landlord-hansen`, 40 acres), `neighbours.json` (`neighbour-hansen` flags), `parcels.json` (40-acre lease), `negotiation/profiles.json`, `lat.md` prose, prior `scoring.md` seed-3 lens artifact |
| `runtime-probed` | **None** |
| `historical` | Prior audit folder (README/stages/findings/verification dated 2026-12-16) used only as a lead for probe targets and finding IDs |

## Explicitly not performed

- No `bun test`, `npm test`, test harness, check chain or CI command.
- No live model provider / LLM API call.
- No fixed-seed dispatcher probe (no operator authorization); runtime behavior is **not re-probed**. Committed artifacts are dated evidence, not proof of today's behavior.
- No source, test, catalog, configuration or `lat.md/` modification; only the ten report files in `prompt_results/entity-readiness/workers/landlord-hansen/` were written.

## Verdict restatement

**Overall: Partially functional.** Technical support: **Partially functional** (identity, rent/notice/Night settle, persisted standing and NAV pass; decision tool dead — LH-C1). Economic: **not established**; no run executed, and source arithmetic shows an exploitable rent/standing ratchet (LH-H1) that would activate once LH-C1 is repaired. Stage results and finding severities are in [README.md](README.md) and [findings-and-fixes.md](findings-and-fixes.md).
