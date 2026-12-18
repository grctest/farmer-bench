# Stage 2 — Acreage reports (alias, units, idempotency, deadline, planted-history binding)

**Stage verdict: Not functional at the public tool surface; the engine mechanic itself is functional.** The only timely direct-filing path drops its acreage argument from the exported schema (ACR-01), and the alternative `apply_grant answers.filedAcres` path is deadline-closed in the signup window. ACR-02 also makes the published signup window non-payable inside the 365-day horizon.

Evidence basis: source-only; seed `1`, standard ruleset, canonical opening, 365-day horizon recorded for reference. No runtime probe.

## Evidence matrix

| Gate | Status | Evidence | Evidence class |
|---|---|---|---|
| Exposed | ✖ | `file_acreage_report` is registered once (`finance.ts:1931`, finance domain, phase `M/A/E`, order 36.11). Static `exportToolSchemas()` inspection shows provider properties `action`, `crop`, `crop_id`, `year`, `yearIndex`, `dry_run` plus unrelated common keys; **`filedAcres`, `filed_acres` and `acres` are absent**. Handler reads `numberArg(input,'filedAcres', numberArg(input,'acres',0))` (`finance.ts:1943-1947`) -> with schema-admitted args only, `filedAcres = 0` -> `VALIDATION_ERROR`. `REQUIRED_TOOL_ARGS` (`registry.ts:491-608`) has no entry for this tool. | source-verified |
| Reachable | ✔ except schema | No `available`/`prerequisite` gate; phase `M/A/E`; no cash/inventory/certification precondition. Dispatch validation (`validationInputSchema = validationSchemaFor('finance', true)`, `registry.ts:882-884`) does admit a guessed `filedAcres` because `VALIDATION_ARG_KEYS` includes all recorded keys (`:638-653`) — but the provider never advertises it. `normalizeToolArgKeys` mirrors `filed_acres→filedAcres` (`registry-types.ts:310`) only when the snake key is supplied. | source-verified |
| Executed | ✔ | `file_acreage_report.invoke` validates crop/acres/year (`finance.ts:1953-1965`), rejects a non-current year (`:1966-1978`) and a day > 137 (`:1979-1996`), dedupes same-year/same-acres as `ALREADY_FILED` (`:1997-2016`), and writes three markers (`:2028-2052`). | source-verified |
| Effective | ✔ | `acreageReportKey` requires a positive finite acreage and a non-blank crop (`programs.ts:963-974`) and produces `acreage_report:<year>:<crop>:<acres>[:<day>]`; `fsa_acreage_day:<year>:<crop>:<day>` and `filed:acreage_report:<year>:<day>` are co-written. `complianceFiledDay` is crop-year scoped (`compliance.ts:201-229`). The acreage is caller-asserted at filing; the state-derived binding happens at payment (stage 3). | source-verified |
| Observable / recoverable | ✔ before deadline; ✖ after | Result echoes `crop`, `filedAcres`, `yearIndex`, `key`, `deadlineDay`, `deadlineBasis`, `electionDeadlineDay`, `signupWindow`, `filedDay` (`finance.ts:2061-2075`). Re-filing with a different acreage is allowed up to day 137; after that, `DEADLINE_PASSED` with `ACREAGE_REPORT_LATE` (`finance.ts:1979-1996`). | source-verified |
| Settled / durable | ✔ | No ledger post at filing; state is `programsState.applications` only (`finance.ts:2053-2060`). | source-verified |
| Repeatable / economical | ✔ / not verifiable | Same-year/same-acre re-file is `ALREADY_FILED` and preserves the earliest filed day via `acreageReportDayFor` (`programs.ts:1021-1048`); a different acreage replaces the report while keeping the earliest day (`finance.ts:2017-2027`). | source-verified / not re-probed |

## Complete trace

- **Public tool and exact schema:** `file_acreage_report` / finance / M-A-E / order 36.11. Handler aliases accepted: `crop | commodity | programId`, `cropId`, `filedAcres | filed_acres | acres`, `year | yearIndex`. Provider-facing schema: see Exposed row. Dispatch schema: broad closed finance `validationSchemaFor('finance', true)` (`registry.ts:260-279, 882-884`).
- **Registration / availability:** `financeToolEntries` spread into `TOOL_REGISTRY`; `providerVisibleTools` admits it (admission `isAgentAdmitted`, `registry.ts:962-964`); no state gate.
- **Handler → engine mutation:** `finance.ts:1937-2076` → `fsaCropKey` (`programs.ts:130-133`), `acreageReportKey` (`:963-974`), `acreageReportDayFor` (`:1021-1048`), `complianceFiledKey` (`compliance.ts:167-182`).
- **Scheduler / Night caller:** none at filing. The report is consumed at Night by `fsaEligibilityForState`/`filedAcreageFor` inside `postFsaArcPlc` (`programs.ts:1555-1558`; wired at `lending-night.ts:129`).
- **Persisted state / invariants:** `programsState.applications` holds `acreage_report:…`, `fsa_acreage_day:…`, `filed:acreage_report:…`. `assertProgramsState` checks only non-empty unique strings (`invariants-extra.ts:1976-1988`) — ACR-06.
- **Observation / alert:** `get_programs` publishes `filedAcreage` and deadline rows naming `file_acreage_report` (`observe.ts:1344-1361`); `get_fsa_payment` publishes `filedAcres` (`finance.ts:1887`). Deadline notices: `upcomingNamedDeadlines` (`finance.ts:267-271`) and `observe-alerts.ts:1006-1011`.
- **Ledger / NAV:** none at filing; no receivable is created (stage 6).
- **Crop normalization / units / years:** `fsaCropKey` maps market ids to FSA keys (`winter_wheat` for wheat); acres are a caller number with no upper bound against field acres (the state-derived spot check is the enforcement point). `yearIndex !== state.clock.yearIndex` is rejected, so a prior-year report cannot satisfy a later year's gate (source-verified).
- **Exact source symbols:** `src/farmbench/tools/registry/finance.ts#financeToolEntries` (`file_acreage_report` at 1931), `src/farmbench/engine/programs.ts#acreageReportKey`, `#parseAcreageReportKey`, `#filedAcreageFor`, `#acreageReportDayFor`, `#fsaCropKey`, `src/farmbench/tools/registry.ts#mutationToolArgKeys`, `#fallbackInputSchema`, `#validationSchemaFor`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`.

## Deadline authority note (ACR-02)

- `FSA_ACREAGE_REPORT_DEADLINE_DAY = 137` (`programs.ts:125`) is the single, consistent acreage deadline in the filing tool, `get_programs`, `upcomingNamedDeadlines`, `observe-alerts` and `fsaEligibility`.
- The election deadline is not single: `FSA_ENROLMENT_DEADLINE_DAY = 30` (`programs.ts:123`, `calibrated-finance.ts:320`) is used by `fsaEligibility` (`programs.ts:364`), `FSA_PROGRAM_DEFINITION.deadlineDay` (`programs registry:179-180`) and as `signupBasis ? FSA_ENROLMENT_DEADLINE_DAY : enrolledDay` in `apply_grant` (`programs registry:1245`); meanwhile `fsaElectionDeadlineFor(day)` returns 345 inside the Sep 16–Dec 11 window (`calibrated-finance.ts:286-334`) and is the `apply_grant` gate (`:1189-1209`) and the published `electionDeadlineDay` in `get_fsa_payment`, `get_upcoming_obligations` and rejection/success payloads.
- Source-derived impossibility: `fsaProgramYearIndexFor(year, day)` returns `year + 1` for a signup-window day (`programs.ts:136-144`), while `postFsaArcPlc` pays only in `clock.yearIndex` (`programs.ts:1516`) and the reference horizon is 365 days (`core/calendar.ts:6`). A signup-window election (day 259–345) therefore cannot pay within the scored season; the legacy day-30 election is the only in-horizon path. No readout discloses `payableWithinHorizon: false`.

## Alternative path (`apply_grant answers.filedAcres`)

- `apply_grant` is hand-written (`schemaWithExtraArgs`, `programs registry:512-515`) and admits `answers` untyped, so `answers.filedAcres` is expressible (`programs registry:1210-1219`).
- It writes the acreage report under `state.clock.yearIndex` (`programs registry:1306-1375`), but the deadline guard at `:1313-1327` refuses a new report when `day > 137`, which is always true in the signup window. Consequently the alternative cannot rescue ACR-01 in the only window where its schema is usable.

## Findings and fixes

See [findings-and-fixes.md](findings-and-fixes.md): ACR-01, ACR-02. Positive/negative regressions are specified there for both.
