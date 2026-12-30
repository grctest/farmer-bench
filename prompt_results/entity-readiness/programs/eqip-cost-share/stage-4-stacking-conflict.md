# Stage 4 — Stacking conflict

## Claim under audit

`programStackingConflict` rejects an eqip claim on acreage already enrolled in
CRP for the same practice year.

## End-to-end trace

| Step | Evidence |
|---|---|
| Public tool | `apply_grant` (`programId: 'eqip'`) and `enroll_crp` (`src/farmbench/tools/registry/leases.ts:2456`). |
| Conflict table | `programStackingConflict` (`src/farmbench/engine/programs.ts:78`–`106`) contains `eqip:crp` and `crp:eqip` (`:95`–`96`) and normalizes stored keys via `normalizeProgramId` (so `crp:crp_ready_strip_35` → `crp`). |
| Apply-time gate | `apply_grant` filters applications through `eqipSiblings`/`stackableApplications` and calls `programStackingAllowed([...conflictApplications, 'eqip'])` → `PROGRAM_CONFLICT` (`programs.ts:795`–`806`). |
| Engine gate | `evaluateExtendedProgram` rejects `PROGRAM_CONFLICT` when any `activeId` conflicts (`src/farmbench/engine/programs.ts:605`–`611`), so EQIP is guarded twice. |
| Preapproval gate | `apply_eqip_preapproval` also refuses `PROGRAM_CONFLICT` (`programs.ts:1473`–`1479`) — so a CRP enrollment blocks a preapproval as well as a claim. |
| CRP side | `enroll_crp` checks the same conflict against `crp:<parcelId>` (`leases.ts:2531`–`2550`), so a prior paid EQIP claim blocks CRP enrollment. |
| Night caller | `crpRentalNight` (`src/farmbench/engine/finance/transfers-night.ts`) pays CRP; no EQIP-specific Night coupling beyond grant receipts. |
| Observation | `PROGRAM_CONFLICT` is returned with `conflictsWith: applications`; `get_programs` returns raw `programsState.applications`. |
| Ledger effect | None on rejection. |
| Primary symbols | `programStackingConflict`, `programStackingAllowed`, `eqipSiblings`, `stackableApplications`, `enroll_crp`. |

## Scope of the conflict (EQ-10)

The check is **farm-wide, not acreage-scoped**. Any `crp:<parcel>` entry blocks
every EQIP claim on every field and vice versa, because `programStackingConflict`
compares normalized program ids only and never resolves the EQIP field to its
parcel. The prompt's intent ("acreage already enrolled in CRP") is therefore
implemented as a stricter whole-farm exclusion.

Reachability note (source-verified): the starting state holds one leased,
non-`program_eligible` parcel (`home_place_40`), while the only
`program_eligible` catalog parcel is `crp_ready_strip_35`
(`src/farmbench/catalog/data/parcels.json:56`), which must be purchased before
`enroll_crp` can succeed. So the CRP half of the conflict is reachable only
after a land purchase and a timely acreage report.

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| `eqip:crp` in conflict set | yes | source-verified |
| Enforced in `apply_grant` | yes (`PROGRAM_CONFLICT`) | source-verified |
| Enforced in `evaluateExtendedProgram` | yes | source-verified |
| Enforced on CRP enrollment | yes | source-verified |
| Scoped to the same practice year | **no** — CRP enrollment is not year-stamped and blocks all later years | source-verified |
| Scoped to the enrolled parcel/acreage | **no** — farm-wide (EQ-10) | source-verified |

## Status

- Evidence class: `source-verified` only. Not re-probed at runtime.
- Outcome: **Functional but over-broad** — the conflict fires in both directions
  and in both gates, but it is a whole-farm exclusion rather than an
  acreage/parcel match.

