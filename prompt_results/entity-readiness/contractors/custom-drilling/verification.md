# Verification record — `drill` audit

## 1. Read set (prompt §1)

Fully read: root `README.md`, root `CHANGELOG.md`; current implementation map
`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`,
`lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`,
`lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`; and the
focus docs `lat.md/machinery-labor.md`. The remaining non-test `lat.md/*.md`
documents were enumerated (`ls lat.md/`) and consulted by targeted content
search for `contractor`, `drill`, `hire_contractor`, `booking`, `capacity` and
`enabling`; the only substantive contractor/design statements found were in
`machinery-labor.md:43-47`, `engine-support.md:47`, `v6-remediation.md:35`,
`tool-catalog.md`, `plan-prompts.md:33`, and the `lat.md/tests/**` spec headings
(which the prompt excludes from status use). `lat.md/tests/**` and
`lat.md/.cache/**` were excluded. `plans/` and `deferred/` were **not** used to
establish current status; where they appear below it is only as dated
`historical` design intent.

`lat search` returned no results (no semantic-search key configured), so
`lat locate` / direct reads were used, per prompt §2.

## 2. Evidence classes

| Class | Used for | Example |
|---|---|---|
| `source-verified` | Every material finding and gate disposition | constants at `contractor-capacity.ts:26-71`; Night wiring at `labor-system.ts:606-611` |
| `committed-artifact` | Dated docs that describe intent, not proof of today's behavior | `CHANGELOG.md:35` (`get_contractor_market` added), `lat.md/v6-remediation.md:35` (contractor settlement wired) |
| `historical` | Prior audits/plans used only to preserve IDs or suggest probes | `agent-readiness-v5/solo-diy-farmer/stage-2-acquisition.md:36` claimed "no production caller" for the settler; **superseded** by current `labor-system.ts:606-611` |
| `runtime-probed` | **None** | see §3 |

## 3. Probe authorization and runtime posture

- No dispatcher probe was run. No live model provider was invoked.
- `bun test`, `bun run check` and the full check chain were **not** run, per
  prompt §2.
- Therefore **no runtime success is claimed**. Arithmetic (pool bounds, rate
  ceiling, reputation factors, penalty) is source-derived and may prove an
  impossibility, but it cannot prove a tool call succeeded.
- Persona recorded for any future probe: seed `1`, ruleset `standard`, opening
  `standard` (`CANONICAL_OPENING_ID` at `opening-scenarios.ts:23`), horizon
  days 1–365, optional second season with the same seed.

## 4. Source-symbol index (all source-verified)

| Area | Symbols (file:line) |
|---|---|
| Service constants | `engine/contractor-capacity.ts#ContractorService` :14-23; `#BASE_RATE_CENTS` :26-36; `#PEAK_WEEK` :39-49; `#SEASON_SPREAD_WEEKS` :52; `#BASE_POOL_CREW_DAYS` :55-65; `#CONTRACTOR_RATE_CEILING_MULTIPLE` :68; `#CONTRACTOR_CANCELLATION_PCT` :71 |
| Capacity/share/curve | `#contractorPoolCrewDays` :90-107; `#contractorBookedShare` :115-136; `#contractorRemainingCapacityPct` :139-150; `#contractorQuotedRateCents` :153-158; `#regionalContractorIndex` :167-174; `commercial-helpers.ts#contractorRate` :8-18 |
| Booking | `#nextWeekWithCapacity` :177-188; `#contractorWeekQuote` :229-256; `#bookContractor` :265-318; `#contractorAdjustedRemainingPct` :327-340; `#applyContractorBookings` :366-378 |
| Penalty/reputation | `#cancellationPenaltyCents` :343-354; `#cancellationPenaltyFromCostCents` :359-363; `#reputationAdjustedContractorCapacityPct` :385-400; `reputation.ts#adjustReputation` :119-151; `#getCounterpartyReputation` :84-92 |
| Tool registration | `tools/registry/machinery.ts#CONTRACTOR_SERVICES` :92-102; `#machineryToolEntries` :180-1508; `#get_machinery_status` :183-305; `#get_contractor_market` :842-884; `#hire_contractor` :885-1427; `#cancel_contractor_booking` :1428-1505; `registry.ts#TOOL_REGISTRY` :380-429; `#TOOL_BY_NAME` :432-441; `#availableToolsForState` :498-517; `#providerVisibleTools` :520-522; `#exportToolSchemas` :586-645 |
| Dispatch | `runner/tool-validation.ts#validateToolArgs` :39-71; `runner/dispatcher.ts` external-labour gate :966-979, validation :1169-1179, invoke :1385-1389; `tools/registry-types.ts#normalizeToolArgKeys` :276-299; `tools/tool-codes.ts#EXTERNAL_LABOR_GATED_TOOLS` :95-100 |
| Enabling action | `tools/registry/field-work.ts#fieldWorkToolEntries` :87-116; `tools/registry-work-order-planting.ts#createPlantingWorkOrder` :385-1123 (seed gate :1046-1058, soil gate :913-944, frost gate :962-1003); `engine/crop-completion.ts#applyPlantCompletion` :438-478 |
| Night settlement | `engine/coop-system.ts#CONTRACTOR_BOOKING_KIND` :230; `#contractorBookingWorkOrder` :280-318; `#contractorBookingFieldEffect` :321-399; `#settleDueContractorBookings` :402-515; `engine/labor-system.ts#contractorBookingEffectInput` :553-580; `#runNightDomainPasses` :582-614; `#createLaborSystem` :623-672 |
| Tick/observe/ledger | `engine/tick.ts#runTick` :88-105; `engine/systems.ts#createStandardSystems` :157-199; `engine/observe.ts#buildObservation` (contractor type :1503-1513, allowExternalLabor :1749); `engine/observe-views.ts` :2360-2384; `engine/ledger.ts#postLedgerEntry` / `LEDGER_ACCOUNTS` :90; `engine/scoring.ts#scoreFarmRun` :813 (ledger balances :154, inventory NAV :452-548, growing stand :951); `engine/finance/obligations-night.ts#PAYABLE_SCHEDULED_KINDS` :46-50, `#upcomingObligationItems` :104-114; `engine/state/invariants.ts#assertStateInvariants` (called at `tick.ts:102-103`) |

## 5. Guardrail compliance

- Nothing in `src/`, `tests/`, catalogs, configuration or `lat.md/` was modified.
- No sibling folder under `entity-readiness/contractors/` was touched; output
  is confined to `entity-readiness/contractors/custom-drilling/`.
- No finding was carried over as a *status* from a prior audit; prior reports
  were used only to note that the historical "settler has no caller" claim is
  now obsolete.
- Advisory-only/unwired mechanics are reported as gaps (e.g. CD-09
  `get_contractor_rate`) rather than treated as loops.

## 6. `lat check` outcome

The post-task `lat check` was invoked twice and returned `Check failed` with no
detailed diagnostics in this environment (no `lat` CLI is on `PATH` outside the
validation tool). This audit was explicitly forbidden from modifying `lat.md/`
(prompt §6 hard guardrail), so no graph edits were attempted and no `lat.md/`
file was changed by this task. The failure is therefore outside the scope of
this read-only audit; it is recorded here rather than "fixed" by touching the
knowledge graph.

## 7. Deliverables checklist

- [x] `README.md` index with persona, verdicts, counts and links
- [x] 12 stage documents, each with an evidence matrix, the full trace,
      exact file:line symbols and evidence class
- [x] `findings-and-fixes.md` — 11 ranked findings, exact fixes, positive and
      negative regression scenarios
- [x] `verification.md` — this record
