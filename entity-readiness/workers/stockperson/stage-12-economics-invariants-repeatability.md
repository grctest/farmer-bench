# Stage 12 — Economics, profit, invariants and repeatability

**Verdict:** Not verifiable. Source shows persistence of specialty, skill, duty and herd-health state across ticks and into scoring, and guard paths fail safely, but no fixed-seed 365-day stockperson season was run, and the published reference driver does not exercise the specialty.

## Evidence matrix

| Gate | Status | Claim | Evidence | Class |
|---|---|---|---|---|
| Exposed | Pass | Workforce/payroll/health tools exposed as prior stages | stages 1–11 | source-verified |
| Reachable | Pass | Standard opening with a hired `livestock` worker can reach every stockperson tool | `registry.ts:498-517`; `registry/labor.ts:94-121` | source-verified |
| Executed | Pass | Systems run in fixed order with invariants after each tick | `tick.ts#CANONICAL_SYSTEM_ORDER:26`, `#runTick:80`; `systems.ts:157-195` | source-verified |
| Effective | Pass (technical) | Wages, fees, penalties, comp, herd health and condition persist and are read by scoring | `labor-system.ts:865-1067`; `herd-health-programme.ts:271-282`; `zone-observability.ts:304-343`; `scoring.ts#scoreFarmRun:813` | source-verified |
| Observable + recoverable | Partial | State is observable but specialty and enabling tools are missing (SP-05, SP-06) | stage 11 | source-verified |
| Settled + durable | Pass | Ledger balance, worker seam enum, task lifecycle and herd invariants checked per tick; season/year boundaries use absolute-day arithmetic | `state/invariants.ts#assertStateInvariants:89`; `state/invariants-extra.ts:483,1103`; `core/calendar.ts` | source-verified |
| Repeatable + economical | Not verifiable | No two-season fixed-seed run; reference baseline does not call `manage_workforce`, so stockperson profitability is unproven | `docs/reference/scripted-year-baseline.json`; `runner/scripted.ts` has no `manage_workforce`/`stockperson` call | committed-artifact + source-verified |

## Full trace

**Public tool / action + exact schema.** Full stockperson tool set from stages 1–11; no stockperson-only tool group exists.

**Registration / availability predicate.** `TOOL_REGISTRY` (`registry.ts:380`) built once, names unique (`:432-441`); `providerVisibleTools` (`:520`), `exportToolSchemas` (`:586`), `availableToolsForState` (`:498`), `validateToolArgs` (`runner/tool-validation.ts:39`), `normalizeToolArgKeys` (`registry-types.ts:276`, applied `dispatcher.ts:1387`), `invokeTool` (`dispatcher.ts:798`).

**Handler.** As prior stages; each mutation tool validates and calls an engine function; rejections return state unchanged (e.g. `delegation.ts:454-487`, `registry/workforce.ts:143-147`).

**Engine mutation.** `runTick` (`tick.ts:80`) advances clock, runs systems in `CANONICAL_SYSTEM_ORDER` (`:26`, `labor` at `:36`), then `assertStateInvariants` (`:89` delegate). `createStandardSystems` (`systems.ts:157-195`) builds `createLaborSystem`. Night passes `runNightDomainPasses` (`labor-system.ts:583`) include herd-work, species chores, standing duties (via `advanceDelegationNight`) and performance. Ledger postings use `postLedgerEntry` (`ledger.ts:132`).

**Scheduler/Night caller.** `createLaborSystem` at `systems.ts:195` in the canonical slot; finance Night passes settle payroll penalty (`finance/payroll-night.ts:19`), and livestock passes settle health/disease (`livestock-tick.ts`).

**Persisted state + invariants.** `WorkerState`, `workerSeams`, `standingDuties`, `taskAssignments`, `healthProgramme`, `drenchResistance`, `conditionScoreHistory` all persist in `FarmState`; `state/invariants.ts:89` composes foundation/extra/livestock checks, including `assertDelegationState` (`invariants-extra.ts:483`) and `assertStandingDutiesState` (`:1103`).

**Observation / alert.** `buildObservation` each round (`observe.ts:1669`) with the gaps in stage 11; `scoreFarmRun` (`scoring.ts:813`) reads terminal state.

**Ledger / NAV settlement.** Wages (`labor` expense), vet fees, training/exam fees, comp premium and claims post to the shared ledger; `computeNav`/`computeDetailedNav` and `livestockNavValueCents` (`zone-observability.ts:304`) price surviving herd head/health/condition once. The published reference artifact reports seed NAVs/profit flags for `scripted_farm_year` (seeds 1–3) under the `standard` ruleset, canonical opening and 365-day horizon; it is a reproducibility artifact, not an AI evaluation, and contains no stockperson scenario.

**Exact source symbols.** `tick.ts#CANONICAL_SYSTEM_ORDER:26`, `#runTick:80`; `systems.ts#createStandardSystems:157`; `state/invariants.ts#assertStateInvariants:89`; `ledger.ts#postLedgerEntry:132`; `scoring.ts#scoreFarmRun:813`; `zone-observability.ts#livestockNavValueCents:304`; `runner/dispatcher.ts#invokeTool:798`; `catalog/data/labour/labour.json` wage bands.

**Evidence class.** Source claims **source-verified**; reference artifact **committed-artifact** and not proof of current stockperson behavior; no **runtime-probed** evidence.

## Economic reconciliation (source-derived, not runtime)

Underlying `livestock` hired worker wage flows from `hourlyWageCents` (catalog livestock band 1600–2800 c/h, though hire validates global 1500–3200 — SP-09). Chore hours are payable via `planChore` (`task-assignments.ts:799-803`), stand-up duty costs via `CARE_TASK_SPECS`, diagnostics via `HEALTH_TASKS` (`herd-health-programme.ts:22-54`), drench via `manage_herd_work`, training `$125` and exams `$60`. Avoided losses run through herd health/condition into NAV (`zone-observability.ts:304-343`). Payroll penalty (convex) and comp premium (6% of covered pay) debit cash. Without a stockperson-specific fixed-seed run, the sign and magnitude of net contribution cannot be asserted.

## Repeatability / guard conditions

Re-assignment, re-training, re-scheduling and second-season persistence are structurally supported (absolute-day stamps, bounded records, canonical invariants). Guard paths fail safely in source: rejected calls return unchanged state; bankruptcy, phase locks, 3-strike call lock and required-argument validation are at `dispatcher.ts:1094-1135,1137-1152,1154-1179`. No harness crash is provable from source alone; none was probed.
