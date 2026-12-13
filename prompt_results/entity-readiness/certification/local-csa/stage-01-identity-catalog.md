# Stage 1 - Identity and catalog

Verdict: **Fully functional**.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| `local_csa` is a catalog row with category `local` | source-verified | `src/farmbench/catalog/data/certifications/certifications.json:89-110` |
| Terms: 0 transition years, 10% audit, 12% premium, 800 cents/acre, 1 record | source-verified | same, lines 92-96 |
| Covered crops: 9 crop ids | source-verified | `certifications.json:97-107` |
| The row validates and its crop ids exist | source-verified | `src/farmbench/catalog/schemas.ts:449-470`; `src/farmbench/catalog/loader.ts:616-630` |
| Exactly one outlet declares `requires_certification: local_csa` | source-verified | `src/farmbench/catalog/data/markets/markets.json:151-175` (`food_hub`, line 171). A catalog scan shows `food_hub` is the only channel with the field; `spot_elevator`, `coop_contract`, `direct_local`, `direct_csa`, `florist_direct`, `flower_cull`, `oil_crush`, `cover_mix_service` have none |
| `get_certifications` exposes the row and its reachability | source-verified | `src/farmbench/tools/registry/certification.ts:391-499` |
| 0 transition years means certified at enrolment, so the 365-day claim is honest | source-verified | `src/farmbench/engine/certifications.ts:187-192`, `:806-821` |

## Complete trace

- **Public tool/action and schema**: `get_certifications` (`domain: certification`, `phase: '*'`, `readOnly: true`, no input schema) - `certification.ts:391-398`.
- **Registration/availability**: `certificationToolEntries` at `src/farmbench/tools/registry.ts:173`; no state predicate in `availableToolsForState` (`registry.ts:955-979`).
- **Handler**: `certification.ts:398-498`.
- **Engine mutation / scheduler / ledger**: none (read-only).
- **Persisted state and invariants**: reads `extendedSystems.certifications.applications` and `programsState.applications`; invariants `assertCertifications` (`src/farmbench/engine/state/invariants-extra.ts:884-940`).
- **Observation/alert**: also summarized in `src/farmbench/engine/observe-views.ts:1187-1216`.

## Notes

The `direct_csa` channel (`markets.json:79-103`, 9 crop ids) neither requires nor pays `local_csa`; the food hub is the only certification outlet. That matches the documented "premium only on certification-requiring outlets" contract, so it is recorded as a design observation, not a finding.
