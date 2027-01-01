# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree. No runtime probe was run.

Audit context: seed `scenario-farm-year`, ruleset `realism_v1`, opening `farm-year-1y`, horizon 365 days / `yearIndex` 0.

## Evidence-class ledger

| Claim class | Count | Note |
|---|---|---|
| `source-verified` | all material claims in this report | every reference below resolved in the current tree |
| `runtime-probed` | 0 | no fixed-seed dispatcher probe was authorized or run |
| `committed-artifact` | 0 used for current behaviour | no dated report or test output is cited as proof of current runtime behaviour |
| `historical` | 1 (resolved-item note only) | the re-audit note's resolved claims were re-checked against source, not taken on trust |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` | Live caller(s) verified |
|---|---|---|---|---|---|
| `src/farmbench/engine/community.ts#driftComplaintRisk` | yes | yes | yes | 12 | `field-work.ts:371`, `registry/community.ts:1981`, `crop-interventions.ts:397`, `community.ts:1084` |
| `src/farmbench/engine/community.ts#recordNeighbourComplaint` | yes | yes | yes | 14 | `registry/community.ts:1703`, `crop-interventions.ts` via `recordDriftComplaint`, `community.ts:1129`, `bees.ts:2125`, `livestock-husbandry.ts:1771` |
| `src/farmbench/engine/community.ts#neighbourSaleBlock` | yes | yes | yes | 5 | `registry/community.ts:597` (`deliver_to_coop`), `:1027` (`trade_with_neighbour`), `:1499` (`donate`) |
| `src/farmbench/engine/community.ts#resolveDonationLot` | yes | yes | yes | 3 | `registry/community.ts:1448` (`donate`) |
| `src/farmbench/tools/registry/community.ts#communityToolEntries` | yes | yes | yes | 3 | imported and spread into `TOOL_REGISTRY` at `tools/registry.ts:31`, `:203` |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 45 | `environmentalQualityBreakdown` feeds its `standingCents` into NAV |
| `src/farmbench/engine/community.ts#neighbourWithinDriftDistance` | yes | yes | yes | 3 | `neighbourIsDriftExposed`, `nearestSensitiveNeighbour`, `waterSetbackGate` call chain |
| `src/farmbench/engine/community.ts#waterSetbackGate` | yes | yes | yes | 3 | `get_drift_risk` (`registry/community.ts:2007`) only — advisory, see NSC6-03 |
| `src/farmbench/engine/community.ts#SPRAY_DRIFT_RISK_TOLERANCE` | yes | yes | yes | 2 | `community.sprayDriftDecision` (`community.ts:1048`) |

No cited anchor is missing, unexported, or zero-caller.

## Tool surface verification

| Tool | Domain | Phase | Required arguments (generated schema) | Provider-visible | Handler |
|---|---|---|---|---|---|
| `get_reputation` | community | `*` | one of `counterpartyId`/`counterparty_id`/`id` | yes | `registry/community.ts:428` |
| `get_community` | community | `*` | none | yes | `registry/community.ts:497` |
| `deliver_to_coop` | community | `M/A/E` | none (accepts `lotId`, `bushels`; requires joined co-op) | yes | `registry/community.ts:516` |
| `trade_with_neighbour` | community | `M/A/E` | `neighbourId` group | yes | `registry/community.ts:910` |
| `share_equipment` / `return_equipment` | community | `M/A/E` | `neighbourId` group for share | yes | `registry/community.ts:1195`, `:1321` |
| `donate` | community | `M/A/E` | `neighbourId`/`neighbour_id`/`recipient` | yes | `registry/community.ts:1415` |
| `file_complaint` | community | `M/A/E` | `neighbourId` group | yes | `registry/community.ts:1662` |
| `respond_to_complaint` | community | `M/A/E` | **requires `neighbourId` group** (see NSC6-04) | yes | `registry/community.ts:1816` |
| `get_drift_risk` | community | `*` | none (`cropId`, `fieldId`, `bufferM` optional) | yes | `registry/community.ts:1950` |
| `spray_field` | field_work | `M/A/E` | `field_id`, `product_id`, `rate_l_ac` groups | yes | `registry/field-work.ts:355` |

`providerVisibleTools()` admits every tool above (`tools/registry.ts:1006`); none is a placeholder and none carries a state `available` predicate that would hide it on the opening state.

## Resolved-item re-check (not re-reported)

| Prior resolved item | Current source check | Result |
|---|---|---|
| `deliver_to_coop` passes the persisted lot to `neighbourSaleBlock` (NSC-01) | `registry/community.ts:597-604` passes `lot`; the handler resolves `lot` and rejects `UNKNOWN_LOT` before the block | confirmed resolved |
| Notice-derived complaint kind (F112-01) | `respond_to_complaint` uses `complaintKindForNotice(notice)` when no record is present (`community.ts:704-749`, `registry/community.ts:1830-1836`) | confirmed resolved |
| Persisted `ComplaintRecord`s (F112-02) | `recordNeighbourComplaint` writes `complaintRecords` and `complaintRecordId`; `complaintRecords()`/`findComplaintRecord` read them | confirmed resolved |
| Buffer-aware `driftComplaintRisk` (F112-03) | `driftComplaintRisk` accepts `bufferM`, `driftBufferMitigationFactor` lowers advisory risk, `get_drift_risk` threads it | confirmed resolved (gate-threading gap is new NSC6-02) |

## `lat.md` references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/community-welfare.md#Community standing` | yes |
| `lat.md/community-welfare.md#Food-bank donation outlet` | yes |
| `lat.md/crop-operations.md#Field spray efficacy and over-application` | yes |
| `lat.md/marketing-channels.md#Direct channels` | yes |
| `README.md`, `CHANGELOG.md` | read |

## Source files re-opened

- `src/farmbench/engine/community.ts` (1867 lines)
- `src/farmbench/tools/registry/community.ts` (2018 lines)
- `src/farmbench/engine/application-constraints.ts` (2123 lines)
- `src/farmbench/engine/market-system.ts` (no community/neighbour symbol — the block reaches sale in the tool handlers, not this module)
- `src/farmbench/engine/markets.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/crop-interventions.ts`, `crop-operations.ts`, `spray-ticket-terms.ts`
- `src/farmbench/engine/food-safety.ts`, `state/community-state.ts`, `state/invariants-community.ts`
- `src/farmbench/engine/observe.ts`, `observe-views.ts`, `finance/lifecycle-night.ts`
- `src/farmbench/tools/registry.ts`, `input-schema-fallbacks.ts`, `registry/field-work.ts`
- `src/farmbench/runner/tool-validation.ts`, `clock.ts`, `scenario.ts`
- `src/farmbench/catalog/data/community/neighbours.json`

## Summary

- Source anchors checked: 9; missing: 0; zero-caller: 0; unexported: 0
- Tools traced through `TOOL_REGISTRY`: 10; all provider-visible
- `lat.md` references unresolved: 0
- Runtime probes: 0 (not authorized)
- Findings recorded: 9 (1 High, 4 Medium, 4 Low)
- Verdict: **Partial** — loop implemented and live at the named symbols; recovery and mitigation defects remain.


---

## Implementation verification (2026-12-31)

Every command was run with `timeout 180` from the repo root `/workspace/farmer-bench`.

### Targeted tests

| Command | Result |
|---|---|
| `timeout 180 bun test tests/unit/agent-readiness-v6-neighbour-complaint-farmer.test.ts` | **pass** — 12 pass, 0 fail (NSC6-01..NSC6-09, including a neighbourId-only response) |
| `timeout 180 bun test tests/unit/entity-readiness/workers-food-bank.test.ts` | **pass** — 23 pass, 0 fail (stale NSC6-05 standing expectation updated) |
| `timeout 180 bun test tests/unit/engine/complaint-record-authority.test.ts` | **pass** — 11 pass, 0 fail |
| `timeout 180 bun test tests/unit/engine/wind-drift-readiness.test.ts` | **pass** — 7 pass, 0 fail |
| `timeout 180 bun test tests/unit/engine/nuisance-complaint-remediation.test.ts` | **pass** — 13 pass, 0 fail |
| `timeout 180 bun test tests/unit/entity-readiness/workers-neighbour-farmer.test.ts` | 19 pass, 1 fail — pre-existing catalog-hash mismatch (`NF-03` `createRun` fails `assertCatalogHashIntegrity`; no catalog file was modified by this work) |

### Lint / format

| Command | Result |
|---|---|
| `timeout 180 bunx biome check tests/unit/agent-readiness-v6-neighbour-complaint-farmer.test.ts tests/unit/entity-readiness/workers-food-bank.test.ts src/farmbench/engine/community.ts src/farmbench/engine/crop-interventions.ts src/farmbench/engine/state/invariants-community.ts src/farmbench/tools/registry.ts src/farmbench/tools/registry/community.ts src/farmbench/tools/registry/field-work.ts src/farmbench/tools/work-order-label-checks.ts src/farmbench/tools/registry-work-orders.ts src/farmbench/tools/registry-work-order-activation.ts` | **pass** (exit 0; warnings/info only) |
| `timeout 180 bunx biome check src/farmbench/tools/registry/machinery/hire-contractor.ts` | pre-existing formatting errors at lines 239 and 1156 (untouched by this work); the added `waterSetbackSprayRefusal` call is format-clean |

### Evidence summary

- NSC6-01: `tests/unit/agent-readiness-v6-neighbour-complaint-farmer.test.ts` — notice-id response restores `min(12, recorded debit)`, consumes the record, and a second response returns `UNKNOWN_NOTICE` with unchanged standing; `complaintChain` matches the persisted record.
- NSC6-02: same test — day 2 (`wind-drift` seed) raw risk 0.316 / buffered risk 0.158; strict `spray_field` holds unbuffered with `DRIFT_RISK_EXCEEDED` and does not hold with `bufferM: 1_000_000`.
- NSC6-03: same test — a `distanceToWaterM: 25` field returns `WATER_SETBACK_VIOLATION` (`set_field_setbacks`) and creates no work order; `get_drift_risk` reports `waterSetback.violation: true`.
- NSC6-04: same test — `validateToolArgs` accepts `complaintId`-only and `neighbourId`-only, rejects empty; a neighbourId-only call answers that neighbour's open complaint; `communityAlerts` exposes raw `complaintId`, `noticeId` and `neighbourId`.
- NSC6-05: same test — `productDonationStandingGain(1000) > productDonationStandingGain(1)`; a 1-unit gift earns 1; a second lot on the same neighbour-day earns 0.
- NSC6-06: same test — graded lot inside a herd withdrawal returns `WITHDRAWAL_ACTIVE` with `enablingTool: get_food_safety_status` (registered tool).
- NSC6-07: same test — standing 40 with 20 donated reports `pricedStanding: 20`; standing 80 with 15 reports 65.
- NSC6-08: same test — 65 records, duplicate ids are rejected by `assertStateInvariants`; a well-formed record passes.
- NSC6-09: same test — a full-lot donation removes the inventory row and a replay returns `INSUFFICIENT_INVENTORY`; the existing product/lot mismatch test in `workers-food-bank.test.ts` passes.
- No golden/reference artifacts were regenerated; no whole-repo checks were run.
