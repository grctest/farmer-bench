# 02 — Acreage reports

## Scope

`file_acreage_report` accepts crop/commodity, `filedAcres`/`acres`, and year aliases; `apply_grant program_id=arc_plc` can also record `answers.filedAcres`. Trace crop normalization, positive-acre validation, idempotent re-filing, replacement keys, deadline enforcement, and binding to planted/history evidence rather than caller assertion alone.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Exposed | `file_acreage_report` registered once, domain `finance`, phase `M/A/E`, provider-visible | `src/farmbench/tools/registry/finance.ts:2020` | `source-verified` |
| Schema | generated fallback schema admits `crop`, `cropId`, `commodity`, `filedAcres`, `filed_acres`, `acres`, `year`, `yearIndex`, `programId` (+ shared migration keys) | `input-schema-fallbacks.ts` JSON `file_acreage_report`, `TOOL_ARG_KEYS_BY_NAME`, `COMMON_TOOL_ARG_KEYS` | `source-verified` |
| Alias normalisation | `filed_acres` → `filedAcres` via `TOOL_ARG_ALIASES`; `commodity`/`cropId`/`programId` are read by `stringArgAny` | `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`; `src/farmbench/tools/registry/finance.ts:2027` | `source-verified` |
| Crop normalisation | `fsaCropKey` → `marketCrop` (`corn_early`→corn, `wheat`/`winter_wheat`→winter_wheat) | `src/farmbench/engine/programs.ts#fsaCropKey` (line 129) | `source-verified` |
| Positive acres | rejects `<= 0`, non-finite, missing | `src/farmbench/tools/registry/finance.ts:2036–2045` | `source-verified` |
| Year binding | rejects any `yearIndex` other than `state.clock.yearIndex` | `finance.ts:2049–2064` | `source-verified` |
| Acre cap | `filedAcres > farmAcreageForAid(state)` → `INVALID_ACRES`; the cap is total field+pasture acres, not per crop | `disaster-aid.ts#farmAcreageForAid`; `finance.ts:2070–2084` | `source-verified` |
| Deadline | `state.clock.day > 137` → `DEADLINE_PASSED` with `reason: 'ACREAGE_REPORT_LATE'` | `finance.ts:2086–2109` | `source-verified` |
| Idempotency | same crop/year/acres → `ALREADY_FILED` (no state change) | `finance.ts:2111–2124` | `source-verified` |
| Replacement | different acres replaces the `acreage_report:` key; earliest previously recorded filing day is retained | `finance.ts:2126–2177`; `acreageReportDayFor` | `source-verified` |
| Persisted keys | `acreage_report:<year>:<crop>:<acres>:<day>`, `fsa_acreage_day:<year>:<crop>:<day>`, compliance `filed:acreage_report:<year>:<day>` | `finance.ts:2160–2175` | `source-verified` |
| `apply_grant` path | `programId:'arc_plc'` + `answers.election|ARC/PLC`, `answers.crop`, optional `answers.filedAcres`; same deadline 137 check | `src/farmbench/tools/registry/programs.ts:1160–1400` | `source-verified` |
| Binding to evidence | not enforced at filing; filing only checks total farm acres. Planted/history binding happens later at `fsaPlantedAcresForCrop` / `acreageSpotCheck` during readout and Night | `programs.ts#fsaPlantedAcresForCrop`; `fsa.ts#fsaPaymentReadout`; `postFsaArcPlc` | `source-verified` |
| Observation | success response discloses `deadlineDay: 137`, `filedDay`, `key`, `electionDeadlineDay`; `ALREADY_FILED` carries only `crop/filedAcres/yearIndex` | `finance.ts:2130–2185` | `source-verified` |
| Ledger / NAV | no ledger effect from filing (compliance evidence only) | n/a | `source-verified` |

## Verdict for this stage

**Fully functional** for the direct `file_acreage_report` path: exposed, reachable, validates, idempotent, retains the earliest filing day on replacement, and stores year-scoped evidence. Two defects affect the election-coupled path:

- **F-07 (Medium)** — during the Sep 16–Dec 11 signup window `apply_grant` elects for `programYearIndex = year+1` (`fsaProgramYearIndexFor`), but if `answers.filedAcres` is supplied it writes the report for `filingYearIndex = state.clock.yearIndex` (`programs.ts:1310`). In year 0 with no spring filing this returns `DEADLINE_PASSED` (day > 137); if a spring report exists it silently overwrites the current-year report and leaves the elected year with no report.
- **F-13 (Low)** — an `apply_grant` call for an unknown non-special `programId` is accepted (`programs.ts:800–840`) and pushed to `applications` with no duplicate check; repeating it produces duplicate keys that `assertProgramsState` rejects.

## Trace notes

- The handler never binds the acreage number to standing crop or field history; a filed report may exceed planted acreage. The binding gate is enforced at `acreageSpotCheck` in `postFsaArcPlc` and in the `fsaPaymentReadout` preview. For a reporting-accuracy persona this is acceptable (reports precede planting) provided the preview is used before day 215.
- Re-filing retains the earliest filing day via `acreageReportDayFor`, so a reporter cannot cure lateness by re-filing after day 137.
- `apply_grant` calls `fsaEligibility` before accepting the election. With `signupBasis=true` it substitutes the day-30 enrolment day and day-137 acreage day so a next-year election can pass in the fall window (`programs.ts:1244–1265`).
- Evidence class: `source-verified`; runtime path not re-probed.

