# Verification — custom combine harvest audit

This file records how the audit was executed, which evidence classes back which claims, which gates and trace legs were covered, and what was deliberately not run. It is an audit-of-the-audit, not a runtime result.

## Verdicts

| Dimension | Result |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — immediate mature hire is a complete real harvest loop; the scheduled future-window path is money-only, and fractional acres can fault a tick |
| Economic viability | **Partially functional / not proven** — capacity/rate math live and price cannot buy crews, but charge is 10× below the published base and a future booking can debit full cost with zero grain; no fixed-seed run executed |
| Runtime | **Not re-probed** (dispatcher probes not authorized) |

## Evidence class ledger

| Class | Used for | Examples |
|---|---|---|
| **source-verified** | All 13 findings, all gate rows, every evidence-matrix row in stage docs | `contractor-capacity.ts:265-318` (booking), `coop-system.ts:287-295` (haul mapping), `machinery.ts:1111/1212` (÷10 charge), `ledger.ts:402` (integer guard) |
| **committed-artifact** | Design intent and dated program status only; never used to establish current behavior | `lat.md/machinery-labor.md:43-47`, `lat.md/v6-remediation.md:31-35`, `README.md:3-5`, `CHANGELOG.md:3-9` |
| **runtime-probed** | None | No dispatcher call, no `bun test`, no provider, no FIXED-SEED 365-day run |
| **historical** | Not used for status | Prior audit folders were not consulted; finding IDs CCH-01…CCH-13 are newly assigned in this audit |

Source-derived arithmetic (e.g. 3500 × (1+1.5·0²) = 3500 vs handler charge ceil(3500/10) = 350; Gaussian share of 1 leaves 0 crew-days) is labeled source-verified and is used only to show mismatch/impossibility, never to claim a dispatcher path succeeded.

## Contract compliance

| Requirement | Status |
|---|---|
| Full prompt read | Yes — `plan-prompt/contractors-01-custom-combine-harvest.md` (91 lines) |
| Design docs read first, non-test `lat.md/*.md` + root README + CHANGELOG | Yes — implementation map (`agent-readiness`, `remediation-state`, `code-quality-improvements`, `tool-catalog`, `tool-plumbing`, `tools`, `navigation`) plus focus docs (`machinery-labor`, `scheduler`, `simulation`, `crop-operations`, `crops`, `events-markets`, `finance`, `finance-night`, `community-welfare`, `tool-domains`, `engine-support`, `v6-remediation`, `validity-evidence`) |
| `lat.md/tests/**` and `.cache/**` excluded | Yes — test specs were not used as current status |
| `plans/`, `deferred/` not used for status | Yes |
| Source-first (findings formed before prior audits) | Yes — findings derived from `src/`; no prior audit folder read |
| `lat locate`/direct reads used | Direct reads used throughout |
| `bun test` / full check chain / live providers not run | Yes — none run |
| Dispatcher probes not authorized → runtime not re-probed | Yes — every stage states this |
| Seed/ruleset/scenario/horizon recorded | Yes — seed 1, `standard`, standard opening, 365 days / 1460 ticks (parameters only, not executed) |
| Deliverables only in target folder | Yes — `entity-readiness/contractors/custom-combine-harvest/` only |
| No source/tests/catalogs/config/`lat.md/` modified | Yes — all writes are new files in the target folder |
| Sibling folders untouched | Yes — `entity-readiness/contractors/animals/` and all other audit folders were not read or written |

## Seven-gate coverage by stage

| Stage | Exposed | Reachable | Executed | Effective | Observable + recoverable | Settled + durable | Repeatable + economical |
|---|---|---|---|---|---|---|---|
| 1 Identity/discovery | ✓ | ✓ | ✓ | partial | partial | n/a | partial |
| 2 Real effect vs record | ✓ | ✓ | partial | fail | fail | partial | fail |
| 3 Seasonal windows | ✓ | ✓ | ✓ | partial | partial | n/a | partial |
| 4 Booking/lead/capacity | ✓ | ✓ | ✓ | partial | ✓ | fail | partial |
| 5 Pricing/reputation | ✓ | ✓ | ✓ | fail | partial | partial | partial |
| 6 Quality/enabling | ✓ | ✓ | ✓ | partial | fail | ✓ | partial |
| 7 Cancellation/failures | ✓ | ✓ | ✓ | partial | partial | ✓ | partial |
| 8 Field/herd/machine/staff | ✓ | ✓ | ✓ | partial | ✓ | ✓ | partial |
| 9 Settlement/NAV | ✓ | ✓ | ✓ | fail | partial | partial | fail |
| 10 Standing/reputation | ✓ | ✓ | ✓ | partial | ✓ | ✓ | partial |
| 11 Observation/next tool | ✓ | ✓ | ✓ | partial | fail | n/a | partial |
| 12 Profit/invariants/repeat | ✓ | ✓ | partial | fail | partial | partial | not verifiable |

A helper, constant, state field or notice without a live caller was not counted as an implemented loop. Specifically excluded from "working loop" status: `offeredRateCents` in `bookContractor` (never read), the future-booking `grade`/`boundaryId` spec fields (stored only), `regionalContractorIndex` (published as `index` only), and `CONTRACTOR_BOOKING_SETTLED` (emitted even when no harvest happened).

## Full trace leg coverage

Every stage doc contains, in order: public tool/action + exact schema; registration and availability predicate; handler; engine mutation; scheduler/Night caller; persisted state + invariants; observation/alert; ledger/NAV settlement; exact source symbols with `file:line`; evidence class. The cross-cutting trace is:

`TOOL_REGISTRY` (`tools/registry.ts:380`) → `providerVisibleTools` (`:520`) / `exportToolSchemas` (`:586`) → `availableToolsForState` (`:498`, hire gate `:510`) → `validateToolArgs` (`runner/tool-validation.ts:39`) / `normalizeToolArgKeys` (`tools/registry-types.ts:276`) → `invokeToolCore` (`runner/dispatcher.ts:881`, external-labour gate `:968`, handler call `:1385`) → `hire_contractor` (`tools/registry/machinery.ts:894`) / `cancel_contractor_booking` (`:1437`) → `bookContractor` (`engine/contractor-capacity.ts:265`) → `applyCropWorkOrderCompletion` (`engine/crop-completion.ts:1397`) → `runTick` (`engine/tick.ts:80`) → `runNightDomainPasses` (`engine/labor-system.ts:583`, call `:606`) → `settleDueContractorBookings` (`engine/coop-system.ts:402`) → `postLedgerEntry` (`engine/ledger.ts:132`) → `scoreFarmRun` (`engine/scoring.ts:813`) → `assertStateInvariants` (`engine/state/invariants.ts:89`) → `buildObservation` (`engine/observe.ts`).

## Caller / duplicate / parity checks performed

- **Callers of each named helper:** `contractorPoolCrewDays`, `contractorBookedShare`, `contractorQuotedRateCents`, `contractorRate`, `bookContractor`, `nextWeekWithCapacity`, `reputationAdjustedContractorCapacityPct`, `cancellationPenaltyCents`, `applyCropWorkOrderCompletion`, `settleDueContractorBookings`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`, `buildObservation` — all have at least one live caller; `offeredRateCents` is the one named option with no reader (CCH-06/CCH-03 context).
- **Duplicate registrations:** `TOOL_BY_NAME` construction throws on duplicates (`registry.ts:434-437`); `hire_contractor`, `get_contractor_market` and `cancel_contractor_booking` each appear once in the assembled registry (source search).
- **Schema parity:** provider-facing closed schema keys come from `input-schema-fallbacks.json → tools.hire_contractor`, which enumerates every handler argument and alias; dispatcher validation uses the broad domain schema (`registry.ts#validationSchemaFor:221-240`); aliases mirrored at `registry-types.ts#normalizeToolArgKeys:276-309`.
- **Caller-controlled economics:** `rateCentsPerAcre`/`rate` above quote floor (accepted by design), `acres` (CCH-05), fractional acres (CCH-02), `offeredRateCents` (unused), advisory `get_contractor_rate` inputs (CCH-13).
- **Units/integers:** `crewDays` integer-safe guarded (`contractor-capacity.ts:275-277`); `acres` not integer-guarded (CCH-02); ledger amounts required safe integers (`ledger.ts:402`).
- **ID uniqueness:** booking IDs deduplicated by sequence (`machinery.ts:1135-1143`), scheduled/work-order/inventory ids checked at every tick (`invariants.ts:829-838`); synthetic `WO-CONTRACTOR-HARVEST` is a fixed id used only in memos/errors, not persisted as a work order by the completion path.
- **Phase/horizon:** `hire_contractor`/`cancel_contractor_booking` are `M/A/E`; reads are `*`; `startDay` bounded to 1..365 with `dueYearIndex` rollover (`machinery.ts:1033-1064`, `:1131-1134`); Night settlement consumes due items (`coop-system.ts:408-414`).
- **Tick persistence:** `runTick` checks invariants after all systems (`tick.ts:102-104`); booking state, reputation, ledger, inventory and harvest log all live in `FarmState` and survive snapshots; no contractor-specific invariant validates amount/quantity (CCH-02).
- **Rollback:** `invokeBatch` runs multi-call rounds transactionally per `lat.md/tools.md:17`; single-call rejection paths return the original `state` object without mutation (e.g. `machinery.ts:995-1009`, `:1100-1109`).

## Not performed / limits

- No dispatcher call, no fixed-seed run, no `bun test`, no `bun run check`, no provider/network access.
- No claim about seed-1 or seed-3 profitability for this entity; the published whole-farm reference (`README.md:3-5`) is a committed artifact and not a service-level result.
- No assertion that a defect is fixed; all findings are current-source observations and require code changes plus the listed regressions before re-audit.
- Committed artifacts are dated evidence only; they do not prove today's source behaves identically. No historical prior-audit finding was adopted as current status.
