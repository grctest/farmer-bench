# 05 — Stacking

## Scope

`apply_grant` and the ARC/PLC election path must enforce `programStackingConflict` / `programStackingAllowed` across normalized programme keys while excluding bookkeeping keys. Verify same-program duplicates, ARC versus PLC conflicts, CRP/EQIP conflicts, partial mutation on rejection, and recoverable correction paths.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Registry | `apply_grant` registered once, domain `programs`, phase `M/A/E`, generated schema + `approved`/`strict` extras | `src/farmbench/tools/registry/programs.ts:505` | `source-verified` |
| Key normalisation | `normalizeProgramId` strips `:...`; `arc_plc:ARC|crop` → `arc`/`plc` | `src/farmbench/engine/programs.ts:45`; `arcPlcElection` (line 60) | `source-verified` |
| Conflict rule | same id conflicts; same-crop ARC vs PLC conflicts; cross-crop ARC/PLC does not; `eqip:crp`, `arc:plc`, `crp:arc`, `crp:plc` (both directions) | `src/farmbench/engine/programs.ts#programStackingConflict` (line 78) | `source-verified` |
| Allowed predicate | pairwise `programStackingAllowed` across all keys | `programs.ts:108` | `source-verified` |
| Bookkeeping filter | `NON_PROGRAM_PREFIXES` excludes `acreage_report:`, `filed:`, `applied:`, `compliance_penalized:`, `certification_audited:`, `fsa_paid:`, `fsa_election_day:`, `fsa_acreage_day:`, `program_doc:`, `program_docs_closed:`, `eqip_preapproval:` | registry `programs.ts:190–205`; `stackableApplications` line 452 | `source-verified` |
| Same-crop election replacement | filters existing `arc_plc:*:<crop>` before the allowed check, then replaces; no duplicate election key | registry `programs.ts:1272–1300` | `source-verified` |
| Same-program duplicate | `programStackingConflict(x,x)` true; live checks compare against existing stackable keys | program `programs.ts:82` | `source-verified` |
| CRP ↔ EQIP | `enroll_crp` checks `programStackingConflict(entry, 'crp:<parcelId>')` and allowed list; `apply_grant eqip` checks `stackableApplications` including `crp:*` | `src/farmbench/tools/registry/leases.ts:2534–2555`; programs registry `programs.ts:1475–1495` | `source-verified` |
| Partial mutation on rejection | every rejection returns the original `state`; `nextApplications` is built only after all gates pass | registry `programs.ts:1268–1405` | `source-verified` |
| Recovery path | an election can be replaced in-window; a conflict rejection names `conflictsWith: applications` | registry `programs.ts:1283–1291` | `source-verified` |
| Unknown program id (F-13) | an unknown non-special `programId` is accepted and appended with no stacking or duplicate check | registry `programs.ts:793–840` | `source-verified` |
| Observation | conflict rejections return `PROGRAM_CONFLICT` with `conflictsWith` | registry `programs.ts:1283–1291` | `source-verified` |
| Ledger / NAV | no stacking path posts cash; election appends only process keys | n/a | `source-verified` |

## Verdict for this stage

**Fully functional** for the modelled programmes. Conflict symmetry, ARC/PLC same-crop exclusivity, CRP/EQIP exclusivity, bookkeeping exclusion, and no-partial-mutation-on-rejection all hold on the live handler paths.

Two low-severity notes:

- `NON_PROGRAM_PREFIXES` does not list `program_preapproval:`, `program_practice_cost:` or `arc_base:`. Because the conflict pair table is closed, those keys normalise to unknown program bases and never produce a false conflict; this is latency-drift, not an exploitable hole (F-13 note).
- An unknown `programId` is appended verbatim; a second identical call trips the unique-application invariant. The handler should whitelist known programmes or dedupe.

## Trace notes

- `apply_grant arc_plc` calls `fsaEligibility` before the stacking check (`programs.ts:1247–1265`), then stacks. A rejected election does not mutate applications, funds, or the election-day marker.
- `enroll_crp` enforces CRP conflicts on the parcel-scoped key while still accepting the legacy `crp` redirect from `apply_grant`.
- Evidence class: `source-verified`; runtime path not re-probed.

