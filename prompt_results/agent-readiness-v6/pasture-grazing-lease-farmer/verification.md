# Verification — pasture and grazing-lease farmer

## Parameters and labels

| Parameter | Value |
| --- | --- |
| Seed | `3` (declared v6 persona-counterfactual fallback; no run executed) |
| Ruleset | `realism_v1` (`engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 1,460 ticks (`core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`) |
| Phase clock | `M/A/E/N` + `R`; grazing/lease tools are phase `M/A/E`, key reads are `*` |
| Runtime probe | **Not re-probed** — no fixed-seed public-dispatcher probe authorized |
| Live provider | none invoked |

Labels used throughout the report: **source-verified** (derived from current
`src/farmbench` and non-test `lat.md/` docs), **committed-artifact** (dated file
evidence such as `docs/reference/scripted-year-baseline.json` or the generated
`input-schema-fallbacks.json`), **runtime-probed** (none in this report), and
**historical** (the prompt's carried F1–F3 descriptions, used only as leads and
re-derived from source). A source-only audit can establish a defect or an
impossibility; it cannot establish that a dispatcher path succeeds at runtime.

## What was and was not run

- **Not run, by operator constraint:** `bun test`, `npm test`, the full check
  chain, CI checks, any test harness, any live model/LLM API, and any dispatcher
  probe. No runtime claim is made.
- **No files modified** outside
  `prompt_results/agent-readiness-v6/pasture-grazing-lease-farmer/`. Source,
  tests, catalogs, config and `lat.md/` were read only.
- **No subagents** were spawned; all work was done in this session.

## Source-first method actually followed

1. Read the prompt, then the non-test `lat.md/*.md` docs plus root `README.md`
   and `CHANGELOG.md`, treating `tool-catalog.md`, `tool-plumbing.md` and
   `tools.md` as the implementation map. Did not read `plans/` or `deferred/`.
2. Formed findings from source before consulting any prior `agent-readiness*` /
   audit material. No prior report exists in the target folder; the prompt's
   carried F1–F3 were treated as **historical** leads only and re-derived.
3. Registry chain: `tools/registry.ts#TOOL_REGISTRY` (844), `#TOOL_BY_NAME`
   duplicate throw (912), `#isAgentAdmitted`/`#providerVisibleTools` (962–969),
   `#availableToolsForState` (1054, including `LIVESTOCK_ONLY_TOOLS` 1041),
   `#fallbackInputSchema` (435), `#mutationToolArgKeys` (392),
   `#canonicalizeProviderSchema` (468), `#exportToolSchemas` (1157).
4. Dispatcher boundary: `runner/tool-validation.ts#validateToolArgs` (252),
   `tools/registry-types.ts#normalizeToolArgKeys` (354) and `#stringArgAny`
   (220). `invokeTool` guard order was read in `runner/dispatcher.ts` but not
   exercised; no probe was run.
5. Handler → engine → Night → observation → ledger/NAV → invariants paths were
   read for each of the seven stages.

## Symbol-ownership confirmations (all source-verified)

| Prompt-named symbol | Current owner confirmed at |
| --- | --- |
| `grazingLeaseCents` | `src/farmbench/engine/parcel-transfers.ts:225` |
| `createLeaseAgreement` | `src/farmbench/engine/lease-engine.ts:236` |
| `leasesToolEntries` | `src/farmbench/tools/registry/leases.ts:376` |
| `PADDOCK_REST_DAYS_REQUIRED` (21), `RESIDUAL_MIN_CM` (8) | `src/farmbench/engine/grazing.ts:68,70` |
| `checkRotation`, `grazePaddock`, `restPaddockGrowth`, `PARASITE_DECAY_PER_REST_DAY` (0.95) | `src/farmbench/engine/grazing.ts:512,256,335,101` |
| `manureHandlingEconomics` | `src/farmbench/engine/grazing.ts:817` (**not** `housing-grazing.ts`); caller `tools/livestock/registry-livestock.ts:3169` |
| `AU_PER_HEAD_BY_SPECIES`, `stockingDensityAuHa`, `overstockingConditionPenalty`, `overstockingMortalityUplift`, `pastureGrowthKgHa`, `grazingDaysAvailable` | `src/farmbench/engine/housing-grazing.ts:38,142,157,174,55,75` |
| `pastureIntake` | `src/farmbench/engine/livestock-tick-helpers.ts:129` |
| `advanceHerdForTick` | `src/farmbench/engine/livestock-tick.ts:727` |
| `reserveCoverageDays`, `conditionDrift`, `allocateSequentialShares` | `src/farmbench/engine/livestock-reserves.ts:272,136,575` — the last is a deprecated alias of `allocateProportionalShares` (540) with no live caller; tick uses 706 |
| `failedInfrastructureKinds` | `src/farmbench/engine/infrastructure-assets.ts:1234` |
| `fieldWorkToolEntries` (`manage_pasture` at order 24) | `src/farmbench/tools/registry/field-work.ts:287,1507` |
| `housingToolEntries` (assign/rotate/graze/fence/heat/establish) | `src/farmbench/tools/registry/housing.ts:1076` |
| `leaseRentNight` | `src/farmbench/engine/finance/obligations-night.ts:393`; composed at `finance-system.ts:168` |
| `postLedgerEntry` | `src/farmbench/engine/ledger.ts:150` |
| `scoreFarmRun` | `src/farmbench/engine/scoring.ts:1291` |
| `buildObservation` | `src/farmbench/engine/observe.ts:4013` |
| `validatePaddockState` / `establishPaddockResult` | `src/farmbench/engine/housing.ts:361,515` |
| `assertStateInvariants` | `src/farmbench/engine/state/invariants.ts:127` |
| `coverFractionForField` | `src/farmbench/engine/soil.ts:1383` |

## Caller searches performed (source-verified)

- `grazePaddock`, `checkRotation`, `restPaddockGrowth`, `advancePaddocksNight`,
  `rotationGate`, `manureHandlingEconomics`, `pastureIntake`,
  `coverFractionForField`, `validatePaddockState`: every caller located; all
  material helpers have live callers. `advancePaddocksNight` is called on Night
  from `engine/livestock.ts:451`; `pastureIntake` from
  `engine/livestock-tick.ts:1311`; `manureHandlingEconomics` from
  `tools/livestock/registry-livestock.ts:3169`.
- `allocateSequentialShares`: **no** live caller; deprecated alias, documented
  in stage 6. Not a finding.
- `rest_paddock`: no public tool or `action` in `src/farmbench/tools`; only the
  deprecated engine alias `grazing.ts#restPaddock` (381). No invented action.
- Paddock removal/retire/delete: no symbol found in `src/farmbench` — the basis
  for PG-03's "no recovery path" claim.

## Committed-artifact vs source checks

- `src/farmbench/tools/input-schema-fallbacks.json` is a committed snapshot of
  per-tool argument keys. It was **not** treated as proof of today's schema: the
  live provider schema is regenerated at module load by
  `input-schema-fallbacks.ts#fallbackArgKeysFor` (1401), which adds
  `COMMON_TOOL_ARG_KEYS`/`V4_HANDLER_ARG_KEYS` (including `paddockId`,
  `paddock_id`, `toPaddockId`, `to_paddock_id`, `days`) to every generated tool,
  then narrowed by `registry.ts#mutationToolArgKeys` against the tool
  description. The apparent missing paddock keys in the JSON therefore do
  **not** become a schema finding.
- `docs/reference/scripted-year-baseline.json` and
  `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS` are
  committed-artifact evidence of a loss-making generic reference year only.
  They are explicitly not used to establish this persona's economics.
- `CHANGELOG.md:141,143` describes hardening of the lease/grazing loop; where
  the current source contradicts it (PG-01), the source governs.

## Document-reference drift noted

- The prompt points to `lat.md/validity-evidence.md#Coverage and methodology` →
  "Agent-readiness v4 remediation sweep". No such subsection exists in the
  current `lat.md/validity-evidence.md` (searched all of `lat.md/` for
  "Agent-readiness", "remediation sweep", "v4 remediation": no matches). The
  nearby coverage/methodology and finding-coverage material
  (`validity/finding-coverage.ts#FamilyCoverage`) was read as the current lead.
  No finding is raised for the stale cross-reference.
- `lat.md/lat.md` and `lat.md/provenance-integrity.md` were read only as
  current-map leads; their claims were not used as evidence without source
  confirmation.

## Verification of each gate class

For all seven stages the same gate ladder was applied: **Exposed** (unique
registry entry, provider visibility, schema parity), **Reachable** (phase,
domain prerequisite, state/cash/inventory), **Executed** (handler → engine
mutation, once-keys, scheduler/Night), **Effective** (real variable changes from
persisted truth), **Observable/recoverable** (specific rejection codes and
enabling tools), **Settled/durable** (balanced ledger, invariants, NAV), and
**Repeatable/economical** (idempotent second cycle, safe guard failures).
Results are in each stage document's trace and evidence matrix.

## Bottom line for verification

- The grazing-lease loop is wired in current source across all seven stages;
  no Critical finding, harness crash or money-mint path was established.
- Seven source-verified defects remain: PG-01 (Medium), PG-02 (Medium), PG-03
  (Medium), PG-04 (Medium), PG-05 (High), PG-06 (Low), PG-07 (Low).
- No carried finding was resolved since the prior audit; the three carried items
  were re-confirmed at their current owners. PG-04–PG-07 are new source-derived
  findings, not re-reported historical items.
- **Runtime behavior was not re-probed**, so no dispatcher-path success, seed
  profitability or economic viability is claimed. Overall verdict: **Partially
  functional**, with economic viability **not verifiable** from a source-only
  audit.
