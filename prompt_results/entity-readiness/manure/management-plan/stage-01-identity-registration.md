# Stage 1 - Identity and registration

## Verdict: partially functional

The MMP is a compliance duty keyed to animal units, not a storage facility. Its
constants are real and the status tool exposes them from state, but it is not a
`MANURE_STORAGE_KINDS` entry and the opening scenario starts exempt.

## Evidence matrix

| Gate | Surface | Value / predicate | Source | Evidence |
| --- | --- | --- | --- | --- |
| Exposed | `get_mmp_status` | phase `*`, compliance domain | `registry/compliance.ts:720-741` | source-verified |
| Exposed | `file_report report_type=mmp` | phase `M/A/E` | `registry/compliance.ts:465-493` | source-verified |
| Effective | threshold | `MMP_ANIMAL_UNIT_THRESHOLD = 500`; `mmpRequired = effective > 500` | `manure-management.ts:17,152-154,257-258` | source-verified |
| Effective | fees | initial 25,000; annual 15 ¢/AU, min 1,500, cap 50,000 | `manure-management.ts:19-25,335-348` | source-verified |
| Effective | retention | `MMP_RECORD_RETENTION_YEARS = 5` | `manure-management.ts:28` | source-verified |
| Reachable | classification | starts `safo_exempt` at 400 AU design capacity | `manure-management.ts:195-205,246-258` | source-verified |

## Trace

- Standard opening: 400 AU of swine-finisher-small design capacity plus ~0.3 AU
  of layer herd (60 head x 0.005 AU) -> `effectiveAnimalUnits` well below 500 ->
  `safo_exempt`.
  The MMP loop only becomes reachable after herd or storage growth.
- `manureStorageAnimalUnits` converts storage capacity at 0.04 AU/kg
  (`1 / beef_cow_calf.manureKgPerHeadPerDay`, 25 kg/head/day,
  `calibrated-livestock.ts:58-63`), so a 12.5 t stockpile alone reaches the 500 AU
  threshold - a strong coupling between storage and MMP.
- The prompt's premise that `MANURE_STORAGE_KINDS` loads the MMP is false; the
  MMP is not a storage kind (MP-05).
