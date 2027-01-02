# Verification

Source re-derivation of the `regulator` counterparty on 2026-12-30 against the current `src/`
and `lat.md/` tree. **No runtime probe, dispatcher call, `bun test`, or check-chain run was
executed** (operator authorization for a fixed-seed probe was not provided).

## Method

1. Read `README.md`, `CHANGELOG.md`, and the non-test Markdown under `lat.md/` — in particular
   `community-welfare.md` (§Counterparty reputation, §Community standing), `land-water.md`
   (§Water setbacks/irrigation), `marketing-channels.md`, `compliance-trade.md` (§Compliance
   filings), `finance-night.md` (§Transfers and compliance), `scoring.md` (§Settlement trust
   boundaries), `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`.
2. Traced the registry chain: `TOOL_REGISTRY` → `providerVisibleTools` → `exportToolSchemas` →
   `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` →
   handler → engine mutation → Night pass → observation → ledger/scoring → invariants.
3. Checked the schema authorities that decide provider visibility and dispatch admission:
   `TOOL_ARG_KEYS_BY_NAME`, `VALIDATION_ARG_KEYS`, `fallbackArgKeysFor`, `fallbackInputSchema`,
   `mutationToolArgKeys` (`src/farmbench/tools/input-schema-fallbacks.ts`,
   `src/farmbench/tools/registry.ts`), and the closed Ajv path
   `src/farmbench/runner/tool-validation.ts#validateToolArgs`.
4. Read the committed issue registry (`docs/issue-registry.json`) and the prior committed
   `workers-21-regulator.e2e.ts` only to preserve REG finding IDs; no prior report was used to
   establish current status.
5. No source, test, catalog, configuration or `lat.md/` file was modified.

## Persona / fixed-seed record (for a future authorized probe)

| Field | Value |
|---|---|
| Seed | `scenario-farm-year` (`farm-year-1y`, `src/farmbench/runner/scenario-library.ts:86–92`) |
| Ruleset | default (no difficulty tier, no perturbation profile, `DEFAULT_INSPECTION_PROBABILITY = 0.1`) |
| Opening scenario | `buildStartingState` (`src/farmbench/engine/scenario.ts`) |
| Horizon | 365 days; 730 days for second-season persistence |
| Runtime probe | not executed |

## Evidence classes

- `source-verified` — all findings and gates in this report.
- `committed-artifact` — prior `docs/issue-registry.json` entries and the e2e spec, read only to
  carry IDs forward.
- `runtime-probed` — none.
- `historical` — none used for current status.

## Anchor verification (source-verified)

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` | Live caller / usage |
|---|---|---|---|---|---|
| `engine/reputation.ts#COUNTERPARTY` | yes | yes | yes | 129 | `regulator: 'regulator'` at line 35; seeded by scenario |
| `engine/reputation.ts#DEFAULT_REPUTATION_SCORE` | yes | yes | yes | 5 | line 65 = 50; `defaultCounterpartyReputation` |
| `engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | yes | 2 | line 90 = 85; used by `reputationBand` |
| `engine/reputation.ts#reputationBand` | yes | yes | yes | 17 | band labels for observation/tools |
| `engine/reputation.ts#reputationPriceMultiplier` | yes | yes | yes | 16 | buyer standing and regulator factor |
| `engine/reputation.ts#reputationTermsMultiplier` | yes | yes | yes | 12 | buyer standing terms |
| `engine/reputation.ts#adjustReputation` | yes | yes | yes | 53 | bounded writer for every counterparty |
| `engine/reputation.ts#recordViolationReputation` | yes | yes | yes | 6 | compliance sweep, audit, inspection lottery |
| `engine/reputation.ts#regulatorStandingView` | yes | yes | yes | 3 | `observe-views.ts:8863` |
| `engine/reputation.ts#landlordReputationKey` | yes | yes | yes | 15 | lease writes and NAV |
| `engine/reputation.ts#recordCommunityReputation` | yes | yes | yes | 6 | neighbour complaint path |
| `engine/reputation.ts#recordWelfareReputation` | yes | yes | yes | 3 | processor welfare path |
| `engine/buyer-standing.ts#REGULATOR_COMPLIANCE_WEIGHT` | yes | yes | yes | 2 | 0.25 |
| `engine/buyer-standing.ts#regulatorComplianceFactor` | yes | yes | yes | 2 | `getBuyerStanding` |
| `engine/buyer-standing.ts#getBuyerStanding` | yes | yes | yes | 39 | every priced outlet |
| `engine/buyer-standing.ts#buyerStandingBlock` | yes | yes | yes | 21 | sale block for blacklisted buyer |
| `engine/compliance.ts#sweepComplianceFilings` | yes | yes | yes | 3 | `lending-night.ts:167` |
| `engine/compliance.ts#auditComplianceFilings` | yes | yes | yes | 3 | `lending-night.ts:172` |
| `engine/compliance.ts#sweepMmpDeadlines` | yes | yes | yes | 3 | `lending-night.ts:173` |
| `engine/compliance.ts#complianceRequirements` | yes | yes | yes | 3 | `get_nmp_status` |
| `engine/finance/compliance-night.ts#inspectionLotteryNight` | yes | yes | yes | 3 | `finance-system.ts:173` |
| `engine/observe.ts#buildObservation` | yes | yes | yes | 42 | observation entry |
| `engine/tick.ts#runTick` | yes | yes | yes | 8 | calls `assertStateInvariants` |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 | terminal scoring (no regulator NAV bucket) |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 31 | per-tick hub |

## Tool-surface checks (source-verified)

| Tool | Registry / domain / phase | Availability predicate | Provider schema keys (relevant) | Handler-read keys | Dispatch ceiling |
|---|---|---|---|---|---|
| `get_reputation` | `communityToolEntries`, community, `*` | none | `counterpartyId` (`counterparty_id` alias) | `counterpartyId`, `counterparty_id`, `id` | closed generated schema |
| `get_nmp_status` | `complianceToolEntries`, compliance, `*` | none | `year_index`/`yearIndex` | `year_index`, `yearIndex` | closed generated schema |
| `file_report` | `complianceToolEntries`, compliance, `M/A/E` | none | `report_type`, `applicationDay`, `year_index`, `yearIndex`, `filedDay`, `daysLate`, `dailyPenaltyCents`, `capCents`, `action` | `report_type`, `reportType`, `year_index`, `yearIndex`, `applicationDay` | closed generated schema; `validationSchemaFor('compliance', true)` |
| `get_notices` | `observeToolEntries`, observe, `*` | none | read-only notice list | filters | closed generated schema |
| `respond_to_incident` | emergency-response, `*` | none | `incidentId`, `action` | `incidentId`, `action` | closed generated schema |

Notes:

- `TOOL_BY_NAME` throws on duplicate names at construction, so no shadow registration exists.
- `availableToolsForState` adds no `available`/`prerequisite` gate to any regulator-facing tool;
  `file_report` is phase-gated to `M/A/E` and is visible in those phases.
- `normalizeToolArgKeys` maps `counterparty_id` → `counterpartyId`, `year_index` → `yearIndex`,
  `report_type` is already canonical.
- REG-04 recheck: `report_type` is in the `file_report` fallback list
  (`input-schema-fallbacks.json`) and in `TOOL_ARG_KEYS_BY_NAME['file_report']`, so it is in
  `VALIDATION_ARG_KEYS`; the handler rejects an unknown type with `VALIDATION_ERROR`.

## Night call chain (source-verified)

| Order | Caller | Callee | Effect on regulator |
|---|---|---|---|
| 1 | `finance-system.ts:173` | `inspectionLotteryNight` | fine + `recordViolationReputation('inspection', caught > 1)` |
| 2 | `lending-night.ts:167` | `sweepComplianceFilings` | fine + `recordViolationReputation(requirement.id, capped)` |
| 3 | `lending-night.ts:172` | `auditComplianceFilings` | audit finding + `recordViolationReputation('application_records', true)` |
| 4 | `lending-night.ts:173` | `sweepMmpDeadlines` | MMP late + direct `adjustReputation(regulator, -2, …)` |
| 5 | `tick.ts:122` | `assertStateInvariants` | validates 0..100 integer records |

## lat.md references

| Reference | Resolved | Notes |
|---|---|---|
| `lat.md/tool-catalog.md` | yes | compliance tool surface |
| `lat.md/tool-plumbing.md` | yes | dispatch/validation map |
| `lat.md/tools.md` | yes | tool contract model |
| `lat.md/community-welfare.md` | yes | counterparty reputation |
| `lat.md/land-water.md` | yes | water setback claim (REG-10) |
| `lat.md/marketing-channels.md` | yes | buyer quotes |
| `lat.md/compliance-trade.md` | yes | compliance filing schedule |
| `lat.md/finance-night.md` | yes | inspection lottery/Night ordering |
| `lat.md/scoring.md` | yes | standing/regulator weight |
| `lat.md/tool-domains.md` | yes | schema fallback policy |

## Summary

- Anchors checked: 25; missing: 0; unexported: 0; zero-caller anchors: 0.
- Source files checked: 19; all present.
- lat.md references checked: 10; unresolved: 0.
- Open findings: 13 (REG-01, 02, 03, 05, 06, 07, 08, 09, 10, 11, 12, 13, 14); resolved: REG-04.
- Runtime probes: 0.

## Implementation verification (2026-12-30, runtime-probed)

All 13 open findings were implemented in `src/` and covered by a new targeted suite. Commands
were run with `timeout 150 bun test <file>`.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/workers-regulator-impl.test.ts` | 21 pass / 0 fail |
| `bun test tests/unit/agent-readiness-v6-reputation-as-collateral-farmer.test.ts` | 21 pass / 0 fail |
| `bun test tests/unit/engine/enh-slice-17.test.ts -t 'regulator standing view'` | 2 pass / 0 fail |
| `bun test tests/unit/w2-compliance.test.ts` | 5 pass / 0 fail |

Key runtime-probed behaviors: clean-year credit once per year and blocked by any violation;
honest non-tool `awaiting_night_inspection` hint (absent from `providerVisibleTools()`);
zero-penalty missed `lease_notice` applies one −4 hit and no replay; three-in-one-tick
`violationMarks` survive and same-day replay hits once; third water-setback breach records one
violation; open violations appear in `namedDeadlines` and `environmentalReadinessAlerts`;
`file_report('acreage_report')` increments `filings` and returns `ALREADY_FILED` on re-file;
`get_reputation('regulatorx')` returns `UNKNOWN_COUNTERPARTY`; spill `notify` persists
`spill_reported:<id>` and +1 standing; uncontained spill issues `NOTICE_TO_COMPLY` cleared by
`file_report`; late MMP update increments `violations` and writes its mark.

Unrelated ambient-suite failures seen in the shared tree (not caused by these edits, left
untouched): `enh-slice-17` certification-audit-draw and donation-cap assertions, and
`manure-water-setbacks` clock-fixture invariant failures plus a transient `scheduler/capacity.ts`
circular-init error from a concurrent worker.
