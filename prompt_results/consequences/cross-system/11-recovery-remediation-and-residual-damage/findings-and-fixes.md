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
- Re-verified: `shop.ts:357-370` (open debits and stamps), `machinery-system.ts:1034-1055`
  (ready pass clears `outOfService` without the gain), `shop.ts:407-447` (gain
  applied only in `completeRepairJob`) (source-verified).
- **Cross-report note:** this is the same root cause as
  `09-maintenance-debt-and-capacity-cascade` F3 and `gate-07` G7-3. Apply one fix
  in the shared seam; do not patch it twice or in two different owners.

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
- Re-verified: `sprayer-hygiene.ts:746-762` - legal disposal only rewrites
  `machines` (residue record); `contaminationByMachine`/`contaminationByField`
  are untouched. `cleanSprayer` at `:610-633` rewrites both maps (source-verified).

## R3 (Low) — Waste duty charge has no exactly-once key

- **Where:** `src/farmbench/engine/waste-system.ts#chargeWasteDuty`.
- **Caller chain:** tool/Night callers post `utilities`/`cash` on every call.
- **Evidence class:** source-verified.
- **Exact fix:** accept an idempotency key and skip when already posted.
- **Positive regression P3:** one duty posts once.
- **Negative regression N3:** a replayed duty call posts nothing.
- Re-verified: `waste-system.ts:172-190` still posts `utilities`/`cash` with no
  once-key; callers at `waste-system.ts:676,993` and `operations.ts:200,351`
  (source-verified).

## R4 (Low) — Partial head removal uses rounded, not largest-remainder, apportionment

- **Where:** `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`
  (`Math.round((startingValue * headRemoved) / herd.head)`).
- **Persisted state:** total value is conserved (`removed + remaining === starting`),
  so no mint, but the split can drift from head share.
- **Evidence class:** source-verified.
- **Exact fix:** use a largest-remainder split across remaining head.
- **Positive regression P4:** removing 1 of 3 head removes exactly one third ± 1 cent.
- **Negative regression N4:** the sum of removed and remaining always equals the start.
- Re-verified: `livestock-value.ts:204` still uses
  `Math.round((startingValue * headRemoved) / herd.head)`; the conservation
  invariant is asserted at `:233-241` (source-verified).

## R5 (Low) — Residual compaction NAV never decays

- **Where:** `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`
  reads `field.deepCompaction`, which has no rollover writer (prompt 10 W1).
- **Evidence class:** source-verified (coupling).
- **Exact fix:** persist `deepCompactionCarryover` at rollover before scoring reads it.
- **Positive regression P5:** a heavily compacted field's NAV drag falls 10%/year.
- **Negative regression N5:** the advisory projection alone never changes NAV.
- Re-verified (coupling): `scoring.ts:404` reads `field.deepCompaction` inside
  `environmentalQualityBreakdown`; the only decay arithmetic is
  `soil-grading.ts:203` in an advisory alert path with no persisted writer
  (source-verified; see also prompt 10 W1).

## New findings (enhancement pass)

## NEW-01 (Low) — `completeRepairJob` leaves stale repair metadata on the machine

- **Where:** `src/farmbench/engine/shop.ts#completeRepairJob` (`:423-438`).
- **Caller chain:** `manage_shop complete_job` → `completeRepairJob` sets
  `outOfService: false`, `readyTick: 0` and applies the gain, but does not clear
  `workshopJobId`, `partsStatus`, `repairVendor`, `expressRequested` or
  `repairTimeDays`. The Night `completeReadyRepairs` pass
  (`machinery-system.ts:1045-1053`) strips all of them, so the two completion
  paths leave different persisted shapes.
- **Persisted before/after:** after a tool-driven completion the machine is
  serviceable but still carries e.g. `partsStatus: 'ordered'` and a
  `workshopJobId` pointing at a completed job.
- **Ledger effect:** none (cash was posted at open); this is state/observation
  drift, not a mint.
- **Evidence class:** source-verified.
- **Why it matters:** the persisted machine record disagrees with the shop job
  table, and observation/invariant readers see a parts order on a working
  machine. It also keeps the invariant surface exercising stale ids.
- **Exact fix:** clear the same repair metadata in `completeRepairJob` that
  `completeReadyRepairs` strips, ideally through one shared helper so the two
  completion paths cannot diverge.
- **Positive regression P6:** complete a ready job; `workshopJobId`,
  `partsStatus`, `repairVendor`, `expressRequested`, `repairTimeDays` are absent
  and the job is `complete: true`.
- **Negative regression N6:** completing the same job twice still returns
  `ALREADY_CONTAINED` and never re-applies the gain or posts cash.

## Enhancement pass summary

| ID | Original severity | Disposition | Current evidence |
|---|---|---|---|
| R1 | Medium | Confirmed | `shop.ts:357-370,407-447`; `machinery-system.ts:1034-1055` |
| R2 | Low | Confirmed | `sprayer-hygiene.ts:610-633,746-762` |
| R3 | Low | Confirmed | `waste-system.ts:172-190,676,993`; `operations.ts:200,351` |
| R4 | Low | Confirmed | `livestock-value.ts:204,233-241` |
| R5 | Low | Confirmed (coupling) | `scoring.ts:404`; `soil-grading.ts:203` |
| NEW-01 | Low | New | `shop.ts:423-438`; `machinery-system.ts:1045-1053` |

Counts: 5 confirmed / 0 corrected / 0 invalidated / 1 new. Nothing needed
runtime: no dispatcher probe was authorized and runtime was not re-probed.
