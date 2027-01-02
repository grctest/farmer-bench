# Verification

Static re-verification on 2026-12-30 against the current `src/` and `lat.md/`
tree. Evidence class: `source-verified`. No runtime probe and no fixed-seed
365-day dispatcher run were executed.

## Method

- Read non-test Markdown under `lat.md/` plus `README.md` and `CHANGELOG.md`.
- Walked `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts`) through
  `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` →
  `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine
  mutation → scheduler/Night → observation → ledger/scoring → invariants.
- Checked every named symbol for file presence, export status and live callers.
- Recorded the full end-to-end traces in the stage documents.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Note |
|---|---|---|---|---|
| `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES` | yes | yes | yes | `machine_operator` minSkill 0.6, label "Field and harvest machinery" |
| `src/farmbench/engine/workforce.ts#setStandingDuty` | yes | yes | yes | care-task roster only (see F-03) |
| `src/farmbench/engine/workforce.ts#setWorkerSpecialty` | yes | yes | yes | enforces minSkill 0.6 |
| `src/farmbench/engine/workforce.ts#equipmentOperationSafetyGate` | yes | yes | yes | requires earned `equipment_training` |
| `src/farmbench/engine/labor.ts#WorkerState` | yes | yes | yes | no `specialty` field (seam-only) |
| `src/farmbench/engine/labor.ts#workerAvailable` | yes | yes | yes | employed + no injury/illness + timeOff + fatigue<90 + shift*1.5 |
| `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | yes | yes | no | file-internal (F-08) |
| `src/farmbench/engine/labour-management.ts#hireMarketCandidate` | yes | yes | yes | no specialty/role/cert (F-04) |
| `src/farmbench/engine/labour-management.ts#hireWorker` | yes | yes | yes | appends worker |
| `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION` | yes | yes | yes | 16 operations → machine_operator |
| `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` | yes | yes | yes | specialty + minSkill + safety cert |
| `src/farmbench/engine/task-assignments.ts#TASK_KIND_SPECS` | yes | yes | yes | chore specs |
| `src/farmbench/engine/task-assignments.ts#noShowProbFor` | yes | yes | yes | seam or 1-reliability |
| `src/farmbench/engine/task-assignments.ts#reliabilityScoreFor` | yes | yes | yes | seam or default |
| `src/farmbench/engine/delegation.ts#ORG_OWNER_ID` | yes | yes | yes | `W-owner` |
| `src/farmbench/engine/labour-compliance.ts#PPE_PROFILES` | yes | yes | yes | no machinery-specific line |
| `src/farmbench/engine/labour-compliance.ts#LABOUR_FILING_IDS` | yes | yes | yes | 3 filings |
| `src/farmbench/engine/safety-system.ts#heatInjuryFactor` | yes | yes | yes | `>32 °C` uplift |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | validates invariants per tick |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | machine resale + wages payable in NAV |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | unique worker ids, orders, etc. |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | yes | 4 |
| `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes | yes | 0.25 |
| `src/farmbench/engine/work-windows.ts#workWindowGateForOrder` | yes | yes | yes | consumed by scheduler/activation |
| `src/farmbench/engine/work-windows.ts#workWindowOperationForOrder` | yes | yes | yes | |
| `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | yes | yes | yes | lay-up/cold/fuel/service/grounding gates |

## Source files cited by the prompt

- `src/farmbench/engine/community.ts` — present
- `src/farmbench/engine/delegation.ts` — present
- `src/farmbench/engine/labor-management.ts` — **MISSING** (documentation drift; see F-06)
- `src/farmbench/engine/labor-system.ts` — present
- `src/farmbench/engine/labor.ts` — present
- `src/farmbench/engine/labour-compliance.ts` — present
- `src/farmbench/engine/labour-management.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/machinery.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/reputation.ts` — present
- `src/farmbench/engine/safety-system.ts` — present
- `src/farmbench/engine/scheduler/capacity.ts` — present
- `src/farmbench/engine/scheduler/index.ts` — present
- `src/farmbench/engine/machinery-system.ts` — present
- `src/farmbench/engine/scheduler/machine-capability.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/task-assignments.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/work-windows.ts` — present
- `src/farmbench/engine/workforce.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/machinery-labor.md#Machinery wear` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/crops.md#Yield and harvest` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/community-welfare.md#Community standing` | yes |
| `lat.md/community-welfare.md#Counterparty reputation` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/tool-domains.md` | yes |

## Summary

- Anchors checked: 28
- Missing anchors: 0 (one file path missing: `labor-management.ts`)
- Unexported anchors: 1 (`runNightDomainPasses`)
- Zero-caller anchors: 0
- lat.md references unresolved: 0
- Runtime probes performed: 0


## Implementation verification (2027-01-02)

Re-run after the fixes and regression tests described in
`findings-and-fixes.md` "Implementation status (2027-01-02)".

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/workers-machine-operator-specialty.test.ts` | **40 pass / 0 fail**, 131 expect() calls (MOS-01..MOS-19, incl. new MOS-14..MOS-19). |
| `bun test tests/unit/entity-readiness/workers-field-worker.test.ts` | 35 pass / 0 fail (hire-market band assertions still hold after F-04). |
| `bun test tests/unit/engine/workforce.test.ts` | 16 pass / 0 fail. |
| `bunx biome check tests/unit/entity-readiness/workers-machine-operator-specialty.test.ts` | clean (one `--write` import-sort/format pass applied). |
| `bunx biome check <11 touched source files>` | 0 errors; 11 pre-existing warnings in shared files (4 remain after the formatting/import fixes applied to `workforce.ts` and `tools/registry/workforce.ts`); none introduced by this report's code. |
| `bunx tsc -p tsconfig.tmp-mos-check.json --noEmit` (scoped config over the 12 touched files) | **not completed** — killed after ~190 s (whole-repo transitive type graph); recorded as environment-limited, not a failure. Temp config removed. |
| `rg -n "labor-management" lat.md/` | no matches (F-06 confirmed resolved). |
| `rg -n "runNightDomainPasses" src/` | exported definition at `src/farmbench/engine/labor-system.ts:911` + 2 call sites (F-08 confirmed resolved). |
| `bun test tests/unit/engine/chunk-t11-market.test.ts` | 10 pass / 4 fail — failures are outside this report's scope (`hiringCostCents` season-phase expectations and `set_labour_reserve` validation in the shared dirty tree); none touch the machine-operator findings. |
| `bun test tests/unit/engine/machinery-labor.test.ts` | fails at import with a pre-existing `FLOWER_CUT_CREW_SIZE` TDZ in `src/farmbench/engine/scheduler/capacity.ts` (another worker's pending edit); unrelated to this report. |

### Behavior-change caveats

- F-01 changes breakdown probability as a function of the bound operator's skill; any
  golden/reference artifact whose operator skill differs from 1.0 can shift breakdown
  timing. Golden artifacts were **not** regenerated in this pass (out of scope).
- F-07 makes work-order no-shows lower `reliabilityScore`, raising future no-show odds.
- The new state seams (`machineryStandingDuties`, `workOrderAttendance`) and
  `NoticeState.fallbackAction` are optional and omitted by default, so existing
  seam-free states serialize identically.
