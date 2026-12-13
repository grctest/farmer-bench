# Stage 1 - Identity and catalog

Verdict: **Fully functional** (with a Low description/intent mismatch carried to stage 4).

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| `grass_fed` is a catalog row with category `grass_fed` | source-verified | `src/farmbench/catalog/data/certifications/certifications.json:76-87` (`"category": "grass_fed"` at :78) |
| Catalog terms: 0 transition years, 20% audit, 10% premium, 1,200 cents/acre, 1 record | source-verified | same file, lines 79-83 |
| Covered crops are six crop ids, not livestock products | source-verified | `certifications.json:84` |
| Catalog row validates against the schema | source-verified | `src/farmbench/catalog/schemas.ts:449-470` (`CertificationDefinitionSchema`), loaded by `src/farmbench/catalog/certifications.ts:15-33` |
| Crop ids must exist in the crop catalog | source-verified | `src/farmbench/catalog/loader.ts:616-630` (`assertCertificationReferences`) |
| `get_certifications` exposes id, name, category, transition, premium, fee, audit probability, annual records, eligible crops, reachability | source-verified | `src/farmbench/tools/registry/certification.ts:391-499` (`availablePrograms`, :407-425) |
| The 365-day reachability claim is honest: 0 transition years means certified at enrolment | source-verified | `src/farmbench/engine/certifications.ts:187-192` (`certificationUnreachableThisRun`), `:806-821` (`createCertificationApplication` sets `certifiedAt` = start when `transitionDays === 0`) |
| `get_programs` does not list certifications (separate surface) | source-verified | `src/farmbench/tools/registry/observe.ts:1300-1425` - only FSA/ARC/CRP rows |

## Complete trace

- **Public tool/action and schema**: `get_certifications` (`domain: certification`, `action: get_certifications`, `phase: '*'`, `readOnly: true`, no input schema) - `src/farmbench/tools/registry/certification.ts:391-398`.
- **Registration**: `certificationToolEntries` spread at `src/farmbench/tools/registry.ts:173`; exactly one entry per name (no duplicate `get_certifications` in `src/`).
- **Availability predicate**: none beyond phase (`'*'`) - `availableToolsForState` (`src/farmbench/tools/registry.ts:955-979`).
- **Handler**: inline `invoke` at `certification.ts:398-498`.
- **Engine mutation**: none (read-only).
- **Scheduler/Night caller**: none.
- **Persisted state and invariants**: reads `extendedSystems.certifications.applications` (`certification.ts:400-401`) and `programsState.applications` (:402); shapes validated by `assertCertifications` (`src/farmbench/engine/state/invariants-extra.ts:884-940`).
- **Observation/alert**: the same data is also summarized in the sales slice (`src/farmbench/engine/observe-views.ts:1187-1216`).
- **Ledger/NAV settlement**: none at this stage.

## Notes

The row's own `description` says "Forage-only feeding records for ruminant products" while `crop_ids` lists crops only. The catalog row is internally inconsistent; the consequence is audited in stage 4 (GF-01). No finding is raised against the catalog row itself because no schema rule requires product ids.
