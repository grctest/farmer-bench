# Stage 5 — Stacking (normalized program keys, ARC/PLC, CRP/EQIP, bookkeeping exclusion)

**Stage verdict: Fully functional.** All applicable gates pass in current source; no finding is raised in this stage.

Evidence basis: source-only; seed `1`, standard ruleset, canonical opening, 365-day horizon recorded for reference. No runtime probe.

## Evidence matrix

| Gate | Status | Evidence | Evidence class |
|---|---|---|---|
| Exposed | ✔ | `apply_grant` registered once (`programs registry:506`, domain `programs`, phase `M/A/E`, order 24) with a hand-written closed schema (`schemaWithExtraArgs('apply_grant','programs',{approved,strict})`, `:512-515`) that admits `programId`/`program_id`, `answers`, `filed_acres`, `crop_id`, `field_id`, etc. `apply_eqip_preapproval` (`:1409`) and `enroll_crp` (leases domain) are the other program-entry tools. | source-verified |
| Reachable | ✔ | No `available`/`prerequisite` gate on `apply_grant`; phase M/A/E; no cash precondition for an election. | source-verified |
| Executed | ✔ | Stacking is checked in the live handlers via `programStackingAllowed([...stackableApplications(applications), key])` at `:573-583` (disaster), `:756-758`, `:795-796` (cost-share/CRP), `:1280-1292` (ARC/PLC), `:1483` (EQIP). All rejection branches return the original `state` unchanged. | source-verified |
| Effective | ✔ | `normalizeProgramId` (`programs.ts:54-63`) maps `arc_plc:ARC:*→arc`, `arc_plc:PLC:*→plc`; `programStackingConflict` (`:78-105`) detects same-id duplicates, same-crop ARC vs PLC, and the symmetric `crp:eqip`, `crp:arc`, `crp:plc` pairs; `programStackingAllowed` (`:108-115`) checks every pair. `NON_PROGRAM_PREFIXES` (`programs registry:196-208`) excludes `acreage_report:`, `filed:`, `applied:`, `fsa_paid:`, `fsa_election_day:`, `fsa_acreage_day:`, `program_doc:`, `program_docs_closed:`, `eqip_preapproval:` from `stackableApplications` (`:453-458`). | source-verified |
| Observable / recoverable | ✔ | Conflicts return `PROGRAM_CONFLICT` with `conflictsWith`/`reasons` (`:1256-1273, 1287-1291`); ARC/PLC re-election simply replaces the same-crop key (`:1275-1296`), which is a recoverable correction path. | source-verified |
| Settled / durable | ✔ | Only `programsState.applications` changes on success; no cash move. Marker uniqueness is guarded by `assertProgramsState` (`invariants-extra.ts:1976-1988`). | source-verified |
| Repeatable / economical | ✔ / not verifiable | Duplicate elections of the same key are refused by the conflict check; re-election replaces rather than duplicates. Profitability not probed. | source-verified / not re-probed |

## Complete trace

- **Public tools / exact schema:** `apply_grant` hand-written schema; `answers.election` (ARC|PLC), `answers.crop`, `answers.filedAcres`; `programId` selects the program; `program_id` is normalized to `programId` at invoke (`registry-types.ts:291, 354-378`).
- **Registration / availability:** `programsToolEntries` → one registry entry; `TOOL_BY_NAME` uniqueness assertion (`registry.ts:908-917`) holds — the registry import succeeded during static inspection.
- **Handler → engine:** `programs.ts#normalizeProgramId`, `#programStackingConflict`, `#programStackingAllowed`; `programs registry#stackableApplications`, `#eqipSiblings`, `#NON_PROGRAM_PREFIXES`.
- **Scheduler / Night caller:** stacking is enforced at application time only; `postFsaArcPlc` reads whatever elections persisted (`programs.ts:1518-1533`) and pays one per crop (`fsa_paid:` + ledger once key). No separate Night stacking re-check is advertised or required.
- **Persisted state / invariants:** `arc_plc:<ARC|PLC>:<crop>`, `crp:<parcelId>`, `eqip:…`, plus excluded bookkeeping prefixes in `programsState.applications`; `assertProgramsState` (`invariants-extra.ts:1970-2023`) validates non-empty unique strings.
- **Observation / alert:** `get_programs` lists applied programs and FSA eligibility (`observe.ts:1311-1373`); `Observation.programHints` maps `crp:` to `enroll_crp` and other program rows to `get_programs` (`observe-views.ts:1695-1705`).
- **Ledger / NAV:** no cash at application; later FSA payment is once per crop/year with sequestration applied (`programs.ts:1693-1722`).
- **Exact source symbols:** `src/farmbench/engine/programs.ts#normalizeProgramId`, `#programStackingConflict`, `#programStackingAllowed`, `#arcPlcElection`; `src/farmbench/tools/registry/programs.ts#NON_PROGRAM_PREFIXES`, `#stackableApplications`, `#programsToolEntries`.

## Checks performed

- Same-program duplicate: `leftProgramId === rightProgramId` → conflict (`programs.ts:82`).
- ARC vs PLC for the same normalized crop via `arcPlcElection` (`:83-90`); different crops do not conflict (`:85-89`).
- Bookkeeping-prefix filtering in the live handler confirmed (`programs registry:453-458`, prefix list `:196-208`), so a filed acreage report, an `fsa_paid:` marker or a closure marker cannot be mistaken for a program election.
- CRP/EQIP, CRP/ARC, CRP/PLC symmetry confirmed in the conflict set (`programs.ts:94-104`); `program_id=crp` is redirected to `enroll_crp` with eligible parcels disclosed (`programs registry:520-543`).
- Partial mutation on rejection: every conflict/ineligibility branch returns the original `state` (`:551-560, 578-582, 1163-1175, 1192-1209, 1256-1273, 1287-1291`).

## Findings and fixes

None in this stage. Cross-stage findings that touch application-time behavior are ACR-01/ACR-02 (stages 2 and 7).
