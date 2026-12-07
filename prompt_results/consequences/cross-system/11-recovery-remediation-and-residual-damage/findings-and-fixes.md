# Findings and fixes

Severity-ranked. All findings are **source-verified**; none were runtime-probed.

## Resolved since prior audit

No prior audit output existed for
`prompt_results/consequences/cross-system/11-recovery-remediation-and-residual-damage/`
at run time. Overlapping audits in sibling consequence folders are **historical**
only and are not claimed resolved without a current source check.

## R1 (Medium) — Shop repair returns a machine to service before its gain lands

- **Where:** `src/farmbench/engine/machinery-system.ts#completeReadyRepairs` vs
  `src/farmbench/engine/shop.ts#openRepairJob`, `#completeRepairJob`.
- **Caller chain:** `openRepairJob` (cash debited, `outOfService`, `readyTick`)
  → Night `completeReadyRepairs` clears `outOfService` at the ready tick →
  `completeRepairJob` applies `conditionGain` only if the agent calls it.
- **Persisted before/after:** cash already reduced; condition unchanged at the
  ready tick; gain applied later (or never).
- **Ledger effect:** quote posted once at open; the gain has no matching state write.
- **Evidence class:** source-verified.
- **Exact fix:** in `completeReadyRepairs`, if `workshopJobId` matches an
  incomplete `RepairJobRecord`, apply and mark it complete under one idempotent
  key, or skip the machine.
- **Positive regression P1:** a shop repair at ready tick applies exactly one gain.
- **Negative regression N1:** without a `complete_job` call, the machine does not
  silently regain capacity with no gain, and cash is not charged twice.

## R2 (Low) — Recovery paths clear different residual layers

- **Where:** `src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate` vs `#cleanSprayer`.
- **Caller chain:** both are public sprayer tools; legal disposal clears active
  residue but leaves `contaminationByMachine`/`ByField`, while clean clears both.
- **Persisted state:** contamination efficacy debits survive a legal disposal.
- **Evidence class:** source-verified.
- **Exact fix:** disclose the remaining debit in the disposal result, or clear it
  under the same paid cleanout.
- **Positive regression P2:** one paid cleanout clears the machine's debit.
- **Negative regression N2:** cleaning machine A leaves machine B's field debit.

## R3 (Low) — Waste duty charge has no exactly-once key

- **Where:** `src/farmbench/engine/waste-system.ts#chargeWasteDuty`.
- **Caller chain:** tool/Night callers post `utilities`/`cash` on every call.
- **Evidence class:** source-verified.
- **Exact fix:** accept an idempotency key and skip when already posted.
- **Positive regression P3:** one duty posts once.
- **Negative regression N3:** a replayed duty call posts nothing.

## R4 (Low) — Partial head removal uses rounded, not largest-remainder, apportionment

- **Where:** `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`
  (`Math.round((startingValue * headRemoved) / herd.head)`).
- **Persisted state:** total value is conserved (`removed + remaining === starting`),
  so no mint, but the split can drift from head share.
- **Evidence class:** source-verified.
- **Exact fix:** use a largest-remainder split across remaining head.
- **Positive regression P4:** removing 1 of 3 head removes exactly one third ± 1 cent.
- **Negative regression N4:** the sum of removed and remaining always equals the start.

## R5 (Low) — Residual compaction NAV never decays

- **Where:** `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`
  reads `field.deepCompaction`, which has no rollover writer (prompt 10 W1).
- **Evidence class:** source-verified (coupling).
- **Exact fix:** persist `deepCompactionCarryover` at rollover before scoring reads it.
- **Positive regression P5:** a heavily compacted field's NAV drag falls 10%/year.
- **Negative regression N5:** the advisory projection alone never changes NAV.
