# Stage 6 - Documents and gates

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `markets-specialty.ts` document gate (`:1019-1035`), `specialty-contracts.ts#cleanoutComplete` (280), `#cleanoutEvidenceStatus` (265), `#specialtyIdentityGates` (1190), `file_specialty_document` tool.

## What works

- With a contract id, the tool requires every document on the programme's terms row; a missing one returns `MISSING_DOCUMENT` with the missing list and `enablingTool: 'file_specialty_document'` before any settlement.
- An already settled lot is refused (`ALREADY_SETTLED`).
- Cleanout is evidence-based: an unevidenced 0/0 log is `no_evidence`, not `met` (`cleanoutEvidenceStatus`), and the `cleanout_log` gate fails closed unless the logged hours meet the machine+bin requirement.
- Identity gates fail closed and refuse settlement, naming `sample_lot` as the enabling tool.

## What is broken

No gate defect: documents change eligibility, not just display.

## Fix

None.
