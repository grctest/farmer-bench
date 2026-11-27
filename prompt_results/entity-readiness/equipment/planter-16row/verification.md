# Verification — Planter (16-row) audit

## Posture

- **Mode:** read-only, source-first. Findings were formed from current `src/` before consulting prior audit folders; prior reports were used only to preserve historical issue IDs and probe hints.
- **Inputs:** all non-test `lat.md/*.md` files (excluding `lat.md/tests/**` and `lat.md/.cache/**`), root `README.md`, `CHANGELOG.md`, then current source. Implementation map used: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`. No `plans/` or `deferred/` status was used.
- **Persona recorded:** seed **3**, ruleset **`standard`**, opening **`CANONICAL_OPENING_ID`**, horizon **365 days / 1460 ticks**. Seed 3 is the only profitable published reference seed (`README.md:3`, `CHANGELOG.md`); no seed-1 or generic reference profitability is attributed to this implement.
- **Runtime:** **not re-probed.** No dispatcher probe was run; no `bun test`, no full check chain, no live provider, no web/network. No claim of runtime success is made.
- **Writes:** only this folder. Source, tests, catalogs, config and `lat.md/` were not modified; sibling folders were not touched.

## Claim classification

| Class | Used for |
|---|---|
| **source-verified** | All stage findings, catalog identity/prices/lead, helper call graphs, ledger/NAV/invariant wiring. |
| **committed-artifact** | Published reference NAV/profitability flags, 1460-tick horizon statement, prior remediation claims in `lat.md/`/`CHANGELOG.md`. Dated evidence, not proof today's source behaves identically. |
| **historical** | Prior audit finding IDs/seeds (e.g. the crops-only queued-seed blocker) referenced without establishing current status. |
| **runtime-probed** | **None.** Explicitly absent. |

## Gate coverage (all 7 gates applied to all 12 stages)

| Gate | Verified coverage | Notable failures |
|---|---|---|
| Exposed | `TOOL_REGISTRY` uniqueness `:432-441`, `providerVisibleTools` `:520-522`, generated schemas `tools/registry.ts:243-256,380-429` | P16-12 |
| Reachable | `availableToolsForState` `:498-517`, `machineCapabilityVerdict` `machine-capability.ts:68-220`, delivery/grounded gates | P16-05, P16-10 |
| Executed | `invokeTool` `runner/dispatcher.ts:798-869`, validation `tool-validation.ts:39`, normalization `registry-types.ts:276`, handler call graphs | P16-02 |
| Effective | Stand creation `crop-completion.ts:438-678`, compaction `soil-grading.ts:93-119`, wear/breakdown `machinery-system.ts:150-309` | P16-01, P16-06, P16-09 |
| Observable + recoverable | `buildObservation`, `NOTICE_TOOL_BY_CODE` `observe-alerts.ts:1495-1547`, rejection early returns | P16-11, P16-08 |
| Settled + durable | `postLedgerEntry`, `scoreFarmRun` `scoring.ts:461-462`, `runTick` `tick.ts:88-113`, `assertStateInvariants` | P16-04 (residual asset) |
| Repeatable + economical | Absolute-day ordinals, year-scoped lay-up/compaction, 365-day horizon | P16-03, P16-07; economics not re-probed |

## Source trace checklist

- `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants: **traced** for all 12 stages; see each stage's "Full trace".
- Callers searched for every named helper in prompt §4. `parseEquipmentCatalog`, `buyMachine`, `leaseMachineCostCents`, `applyMachineWear`, `weatherWearMultiplier`, `machineWorkRateFactor`, `machineGrounded`, `GROUNDED_CONDITION`, `checkMachineConfigure`, `machineHoursUntilService`, `breakdownHazard`, `repairDowntimeDays`, `repairQuoteCents`, `resolveFactoryOptions`, `resaleValueAtCondition`, `auctionRealisedGrossCents`, `auctionSettlement`, `machineFuelBurnL`, `coldStartFailureRisk`, `machineColdExposureLossPct`, `applyMachineLayUp`, `runScheduledMaintenance`, `applyCalibrationConsequences`, `CALIBRATION_KINDS`, `CALIBRATION_INTERVAL_DAYS`, `planterSeedErrorPct`, `unevenEmergencePenaltyPct`, `applyFieldOperationCompletion`, `applyCropWorkOrderCompletion` all have live callers; the consequences of three are notice-only or caller-controlled (P16-01, P16-02, P16-09).
- Success/rejection paths, duplicate registrations, schema parity, caller-controlled economics, integer/units, ID uniqueness, phase/horizon and tick persistence: checked and reported in stages 1–12 and findings.

## Verdicts

- **Overall: Partially functional.** The plant→stand→harvest→NAV spine is live, but multiple planter-specific advertised seams are dead, notice-only, caller-controlled or non-terminating.
- **Technical support: Partially functional** — 2 Critical, 3 High, 6 Medium, 2 Low findings.
- **Economic: Not verifiable.** No fixed-seed entity run was authorized or performed; published reference profitability is a committed artifact and is explicitly not attributed to `planter_16row`. The 9 ac/h advantage itself is not simulated (P16-02), so no entity margin can be inferred from source arithmetic alone.

## Not claimed

- No runtime success, dispatcher probe result, test result, or full-check result is claimed.
- No profitability figure, NAV delta or acreage yield is attributed to this implement.
