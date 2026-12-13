# Stage 7 - Remediation

Question: can the agent repair custody gaps before sale and recover the value?

## Evidence chain

- Chain-duty records are repairable: `record_chain_audit` (`foundation.ts:1140-1210`) writes a row, and completed work is the evidence (`chain-audit.ts:100-114`). A duty can be completed by doing the work then recording it, or waived with a note (which does not make the chain traceable, stage 4).
- Lot lineage is not repairable: `traceabilityComplete` reads `seedLotId`, `processedFromLotId`, `seedLot`, `harvestReport` and `origin` (`food-safety.ts:388-411`). No public tool writes those fields after lot creation - the only writers found are lot-creation sites (`registry-livestock.ts:2028`, `animal-care.ts:1476-1481`, `work-order-planting` seed-lot stamping, `hire-contractor.ts:663`).
- A failed residue result is permanent: `withPersistedResidueResults` stamps `residueTestResult` on the lot (`food-safety.ts:355-373`), and both the lab tool and the sale gate return the persisted result instead of re-rolling (`food-safety.ts:211`; `food-safety-residue-lab.ts:109-125`). Re-testing returns `alreadyTested: true` with no fee and the same failure.

## What works

The agent can repair the *chain audit* half before a sale: do the missing work, record it, and unlock the honey donation gate, the clean-audit credit and conduct score. Waiving a duty is recorded but does not restore traceability.

## What is broken or missing

- Custody gaps on a lot cannot be repaired by any tool; the agent can only avoid them at creation.
- One failed lab screen permanently condemns the lot's residue gate. There is no retest, clear, or appeal, even when the failure was the foreign-matter branch caused by missing lineage that the agent has since addressed.
- The `TRACEABILITY_INCOMPLETE` block names `record_chain_audit` as the enabling tool (`food-safety.ts:875-882`), which cannot fix lot lineage - a misleading repair hint.

## Agent impact

A single unlucky or premature test is an irreversible dead end, and the suggested remedy does not address the cause.

## Fix

- Add a `record_lot_origin` / lineage repair tool (bounded: only fills missing origin fields from persisted seed/harvest/work-order truth, never overwrites).
- Allow one paid re-test after lineage changes (or when the prior failure reason was `FOREIGN_MATTER`), with the once-per-year fine key preserved.
- Point the block at the real enabling tool per missing field.
