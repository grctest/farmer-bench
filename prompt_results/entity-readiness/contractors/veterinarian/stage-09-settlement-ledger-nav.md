# Stage 9 - Settlement and ledger/NAV

Verdict: **Partially functional** (VET-03: the effective first vet visit is 16,000c and a script reissue charges again).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Consult fee posts once | one `professional_fees` debit / `cash` credit at booking; the reply path posts no ledger entry | source-verified: `src/farmbench/engine/consultation.ts:452-475,527-722` |
| No second charge when the reply arrives | `advanceConsultationNight` has no `postLedgerEntry` call | source-verified: `consultation.ts:527-722` |
| `call_vet` fee | 8,000c base, standing-scaled, debited to `veterinary` | source-verified: `src/farmbench/engine/livestock/call-vet.ts:14,43-74` |
| Script fee before the visit | `issue_vet_script` charges `VET_VISIT_FEE_CENTS` (8,000c) to `veterinary`, and `call_vet` requires the script | source-verified: `src/farmbench/tools/registry/animal-care.ts:1510-1575`; `livestock/call-vet.ts:30-40` (VET-03) |
| Script reissue same day | the script id is `VETS-<year>-<day>-<herd>-<kind>`; issuing again charges 8,000c and replaces the record | source-verified: `src/farmbench/engine/livestock-husbandry.ts:1156-1186`; `animal-care.ts:1537-1568` (VET-03) |
| Pregnancy check fee | 1,500c to `veterinary`, recorded as a `preg_check` health outcome | source-verified: `registry-livestock-husbandry.ts:671-760` |
| Assisted birth fee | method-dependent 3,000/12,000/35,000 to `veterinary` | source-verified: `registry-livestock-husbandry.ts:816-876`; `src/farmbench/engine/livestock-ration.ts:1331-1335` |
| Euthanasia fee | 15,000c vet fee + 2,500c/head disposal, both standing-scaled, to `veterinary` | source-verified: `src/farmbench/tools/registry/animal-care.ts:1646-1670` |
| Routine-care fees | `CARE_TASK_SPECS` cost posted through the care expense account | source-verified: `src/farmbench/engine/care.ts:58-150`; `animal-care.ts:428-560` |
| NAV counts the expenses | cash falls; `computeNav` sums cash, inventory and livestock value; `scoreFarmRun` = terminal - opening NAV | source-verified: `src/farmbench/engine/scoring.ts:800-890,1320-1377` |
| Euthanasia book loss | `recordLivestockWriteOff` records the removed book value | source-verified: `animal-care.ts:1671-1695` |
| Herd change survives tick/year | herd state and scripts are ordinary persisted state validated by invariants | source-verified: `src/farmbench/engine/state/invariants-livestock.ts:328-350`; `lat.md/persistence.md` |

## Notes

- The consult fee is the only charge for advice; every real procedure posts its own fee exactly once.
- The double "vet-visit fee" (script + call) is the pricing defect; it is not a double-post of one charge but two differently named charges.
