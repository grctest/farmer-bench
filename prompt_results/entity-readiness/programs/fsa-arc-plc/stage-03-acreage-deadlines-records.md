# Stage 3 - Acreage, deadlines and records (`arc_plc`)

The day-30 election deadline, day-137 acreage deadline, day-215 payment day and
the 5% spot-check tolerance, with the missed-deadline path.
Evidence setup: seed 42, ruleset `standard`, opening scenario "standard
diversified farm", horizon 365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Public tool/action (acreage) | `file_acreage_report` (`domain: finance`, `phase: M/A/E`) | `src/farmbench/tools/registry/finance.ts:1810-1950` | source-verified |
| Acreage schema | `crop`/`commodity`/`cropId`, `filedAcres`/`acres`, `year`/`yearIndex` | `finance.ts:1817-1831`; generated keys in `src/farmbench/tools/input-schema-fallbacks.json` | source-verified |
| Handler deadline check | `state.clock.day > 137` rejects with `DEADLINE_PASSED` / `ACREAGE_REPORT_LATE` | `finance.ts:1858-1875` | source-verified |
| Current-year restriction | non-current `yearIndex` rejected `VALIDATION_ERROR` | `finance.ts:1845-1857` | source-verified |
| Idempotence | same year/crop/acres -> `ALREADY_FILED` | `finance.ts:1876-1895` | source-verified |
| Earliest filing day retained | `filedDay = acreageReportDayFor(...) ?? clock.day` | `finance.ts:1896-1906`; `programs.ts#acreageReportDayFor` (`:994-1021`) | source-verified |
| Persisted keys | `acreage_report:<year>:<crop>:<acres>:<day>`, `fsa_acreage_day:<year>:<crop>:<day>`, `filed:acreage_report:<year>:<day>` | `finance.ts:1907-1931`; `programs.ts#acreageReportKey` (`:936-947`); `src/farmbench/engine/compliance.ts#complianceFiledKey` | source-verified |
| Election deadline enforcement | `apply_grant` rejects `clock.day > fsaElectionDeadlineFor(clock.day)` | `registry/programs.ts:1185-1205` | source-verified |
| Payment day | `FSA_PAYMENT_DAY = 215`, Night-only settlement | `programs.ts:127`, `:1488-1489` | source-verified |
| Spot tolerance | `FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5` | `programs.ts:896`; used `:1564` | source-verified |
| Spot-check function | filed vs planted, 5% default | `programs.ts#acreageSpotCheck` (`:1721-1769`) | source-verified |
| Missed-deadline label at Night | `ACREAGE_REPORT_LATE` notice | `programs.ts:1532-1551` | source-verified |
| Compliance consequence | acreage report due 137, 2,500c/day capped 75,000c, reputation -2, missed outcome `coverage_reduced_or_voided` | `src/farmbench/engine/compliance-system.ts#COMPLIANCE_FILING_REQUIREMENTS` (`:53-63`); sweep `src/farmbench/engine/compliance.ts#sweepComplianceFilings` (`:316-441`) | source-verified |
| Compliance read scoped to year | prior year cannot suppress the next year's obligation | `compliance.ts#complianceFiledDay` (`:202-262`); `lat.md/compliance-trade.md:17` | source-verified |
| Observation | deadlines published by `get_programs` and `get_upcoming_obligations` | `registry/observe.ts:1342-1363`; `registry/finance.ts:258-266` | source-verified |

## Trace

Election (day 1-30 in a normal year, or the fall window 259-345 targeting the
next year) is refused after the deadline with a structured `DEADLINE_PASSED`
payload carrying the signup window, the authoritative deadline and the ignored
caller deadline fields (`registry/programs.ts:1185-1205`).

The acreage report is filed either directly (`file_acreage_report`) or as part
of the election (`answers.filedAcres`). Both paths:

- reject filings for another year (`finance.ts:1845-1857`);
- reject filings after day 137 unless a report already exists for that year
  (`finance.ts:1858-1875`, `registry/programs.ts:1309-1324`);
- replace the same year/crop record while preserving the earliest filing day
  (`finance.ts:1896-1931`, `registry/programs.ts:1325-1370`);
- write the compliance evidence marker consumed by the Night compliance sweep.

A late but recorded report is labelled `ACREAGE_REPORT_LATE` at Night and
withheld (`programs.ts:1532-1551`); an unfiled report after day 137 triggers
the compliance obligation (2,500c/day, capped at 75,000c) plus a reputation hit
in `sweepComplianceFilings`. So the missed-deadline path is specific and
non-destructive: the tool returns unchanged state, and the Night path posts a
sized penalty instead of a payment.

The 5% spot check is applied only at settlement and in the readout, against
`fsaPlantedAcresForCrop`, which prefers standing crop, then this year's field
history, then base acres (`programs.ts:1138-1169`). Because base acres is the
last fallback, an agent that files exactly its base acres always passes even
with nothing planted, so the spot check is weak in the common case
(stage 4 note).

One friction: a fall-window election that redundantly passes `filedAcres`
without a prior report returns `DEADLINE_PASSED` and discards the otherwise
valid election, without saying the election was not recorded (FA-10).

## Gate classification

- **Exposed: pass** - both tools registered once with closed schemas.
- **Reachable: pass** - deadlines are within the 365-day horizon and the phase
  windows allow the calls.
- **Executed: pass** - real handler mutations and persisted markers.
- **Effective: pass** - day-137 and day-30 deadlines are enforced at both the
  tool and the Night gate.
- **Observable: pass** - all three deadlines are published by `get_programs` and
  `get_upcoming_obligations`, and the late/missing outcomes carry distinct
  labels.
