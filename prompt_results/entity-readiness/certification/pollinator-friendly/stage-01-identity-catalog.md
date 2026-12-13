# Stage 1 - Identity and catalog

Verdict: **Fully functional**.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| `pollinator_friendly` is a catalog row with category `pollinator` | source-verified | `src/farmbench/catalog/data/certifications/certifications.json:112-133` |
| Terms: 0 transition years, 15% audit, 6% premium, 1,000 cents/acre, 1 record | source-verified | same, lines 115-119 |
| Covered crops: sunflower, canola, pumpkin, dry_bean, alfalfa, cover_mix, soybean | source-verified | `certifications.json:120-132` |
| The row validates and crops exist | source-verified | `src/farmbench/catalog/schemas.ts:449-470`; `src/farmbench/catalog/loader.ts:616-630` |
| `get_certifications` exposes the row | source-verified | `src/farmbench/tools/registry/certification.ts:391-499` |
| 0 transition years means certified at enrolment; the 365-day claim is honest | source-verified | `src/farmbench/engine/certifications.ts:187-192`, `:806-821` |
| The catalog documents that no apiary-standing effect is simulated | source-verified | `certifications.json:133` |

## Complete trace

- **Public tool/action and schema**: `get_certifications` (`domain: certification`, `phase: '*'`, `readOnly: true`, no input schema) - `certification.ts:391-398`.
- **Registration/availability**: `certificationToolEntries` at `src/farmbench/tools/registry.ts:173`; no state predicate.
- **Handler**: `certification.ts:398-498`.
- **Engine mutation / scheduler / ledger**: none (read-only).
- **Persisted state and invariants**: reads applications; `assertCertifications` (`src/farmbench/engine/state/invariants-extra.ts:884-940`).
- **Observation/alert**: also in `src/farmbench/engine/observe-views.ts:1187-1216`.

## Notes

PF-05 (cover_mix has no sale outlet) and PF-06 (apiary neutrality) are catalog-level observations carried to the findings file.
