# Stage 1 — Identity and catalog

**Verdict: Fully functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `landlord-hansen`, 40 acres, named lessor | `src/farmbench/catalog/data/community/landlords.json:4-8` | source-verified |
| `NAMED_LANDLORD_ID = 'landlord-hansen'` | `src/farmbench/engine/lease-shared.ts:11` | source-verified |
| Opening lease `landlordId` stamp | `src/farmbench/engine/scenario.ts:375` | source-verified |
| Named reputation seeded | `src/farmbench/engine/scenario.ts:589-593` | source-verified |
| `landlordReputationKey` resolves it | `src/farmbench/engine/reputation.ts:167-180` | source-verified |
| Catalog dedup validation | `src/farmbench/catalog/community.ts:39-71` | source-verified |

## Complete trace

- Catalog row loaded and validated; named id stamped into `LeaseAgreement.landlordId`; reputation graph seeds `landlord-hansen` at 50.
- State persisted, not a display constant.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Catalog record/key exists with documented attributes — yes. State persisted — yes.

## Findings raised here

- None beyond `findings-and-fixes.md`.
