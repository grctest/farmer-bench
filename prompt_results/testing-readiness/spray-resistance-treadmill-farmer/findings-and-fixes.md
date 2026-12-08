# Findings and fixes (spray-resistance treadmill)

Ranked by severity. Evidence labels; no runtime probe was performed.

---

## F-11-01 - High - Contractor spray bypasses label, REI, buffer, changeover and threshold gates

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/machinery/hire-contractor.ts`
  (`:981-1043`); compare `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`
  (`:1864-1867`, `:2087`).
- **Why:** the immediate contractor spraying branch only requires a
  `productId` and a positive `rateLPerAcre`, then builds a synthetic
  completed order and calls `applySprayWorkOrder`. It never calls
  `checkApplicationLabel` (stage, buffer, REI, max rate, wind), never calls
  `changeoverReason`, never calls `sprayThresholdBlock`, and never checks the
  duplicate-spray window. An agent can therefore apply any product at an
  arbitrary positive rate on any stage, over buffer/REI, with an uncleaned
  incompatible sprayer, through the contractor path - exactly the gates the
  owned `spray_field` path enforces. This is a tool-boundary inconsistency and
  an exploitable bypass of the spray compliance system.
- **Exact fix:** in the contractor spray branch, resolve the same gates
  `spray_field` uses before settling: call `checkApplicationLabel` with
  state-derived conditions (via the shared work-order planning context),
  `changeoverReason` for the bound sprayer (or refuse when none is
  registered), `sprayThresholdBlock`, and `duplicateSprayForField`; reject
  with the same codes (`LABEL_VIOLATION`, `LABEL_RATE_EXCEEDED`,
  `DUPLICATE_SPRAY`, `UNCLEANED_CHANGEOVER`). Alternatively route contractor
  spray through `createSprayWorkOrder` + the scheduler rather than a
  synthetic completed order.
- **Positive regression:** a contractor spray at an over-label rate or on a
  blocked-REI field is refused with the same code as `spray_field` and moves
  no crop state.
- **Negative regression:** a legal contractor spray still consumes the
  product, settles drift complaints and records residue.
- **Re-verified:** `hire-contractor.ts:981-1043` still validates only
  `productId` plus a positive rate and calls `applySprayWorkOrder` on a
  synthetic completed order. The owned path's gates are live elsewhere:
  `spray_field` checks window/drift/threshold/label rate/duplicate spray
  (`field-work.ts:367-442`) before `createSprayWorkOrder`
  (`registry-work-orders.ts:1790`), which adds changeover
  (`:1864-1873`), zone/standard label blocks (`:2040-2084`) and
  `applySprayLabelChecks` (`:2087`). `applySprayWorkOrder` settles
  drift/complaints but does not re-check the label gates
  (`engine/crop-operations.ts:1190, 1277-1289`) (source-verified).
- **Fix assessment:** Valid as written; routing through
  `createSprayWorkOrder` + the scheduler is the safer variant because it keeps
  one gate authority. One correction: do not refuse merely because no sprayer
  is registered - `changeoverReason` is a no-op for unregistered machines
  (`sprayer-hygiene.ts:276-289`), and the owned path with no `machineId` also
  skips it; requiring a registered machine would regress legal contractor
  spraying. Regression to watch: contractor spray deliberately has no
  operator/machine state, so label context must be derived from the field,
  product and clock, not from a sprayer that does not exist.

---

## F-11-02 - Medium - Illegal rinsate disposal is not cheaper than the legal path

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate`
  (`:699-772`).
- **Why:** both the legal and illegal branches charge the same
  `RINSATE_DISPOSAL_COST_CENTS`. The illegal branch additionally risks
  `ILLEGAL_RINSATE_FINE_CENTS` on a seeded detection roll and leaves the
  tank residue (and the changeover refusal) in place, while the legal branch
  clears residue. Illegal disposal is therefore strictly dominated - the
  documented "cheaper illegal path with a seeded detection roll" has no
  upside, so the risk/reward decision the mechanic is meant to create does
  not exist.
- **Exact fix:** make the illegal path cheaper (e.g. skip the disposal cost,
  or price legal disposal higher to reflect containment), so the agent trades
  a saved cost against the detection fine and residual contamination.
- **Positive regression:** an undetected illegal disposal costs less cash than
  a legal one and leaves residue; a detected one costs more.
- **Negative regression:** the legal path still clears residue and posts one
  balanced ledger entry.
- **Re-verified:** both paths still pay `RINSATE_DISPOSAL_COST_CENTS = 1_500`
  (`sprayer-hygiene.ts:44, 732`); illegal adds a 25% seeded detection roll
  (`RINSATE_DETECTION_PROBABILITY = 0.25`, `:46, 721-730`) and a 25,000 cent
  fine (`ILLEGAL_RINSATE_FINE_CENTS`, `:45, 731`), and only the legal path
  clears residue (`:750-756`) (source-verified).
- **Fix assessment:** Needs improvement. Simply skipping the disposal cost on
  the illegal path still leaves negative expected value: 0.25 x 25,000 = 6,250
  cents expected fine versus 1,500 saved, and illegal also keeps the residue
  that refuses an incompatible changeover. Tune at least one more lever
  (detection probability, fine, or a higher legal containment cost) so the
  undetected illegal path is cheaper in expectation, or document the mechanic
  as an intentionally dominated compliance choice. Regression to watch: the
  same-day idempotency id (`rinsateRecordIdFor`, `:561-567`) means an illegal
  disposal blocks a legal cleanup on the same machine-day.

---

## F-11-03 - Low - `zoneLabelCheck` has no live caller

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#zoneLabelCheck`
  (`:931`).
- **Why:** the zone-scoped label helper is exported but only referenced in
  comments; the zone spray path actually delegates to
  `checkApplicationLabel` through `work-order-label-checks.ts`. It is a helper
  with no live caller, which can mislead a reader into thinking zone labels
  take a different authority.
- **Exact fix:** remove `zoneLabelCheck` (or wire the zone path to it and drop
  the duplicate), keeping one authority.
- **Positive regression:** zone label refusals are unchanged.
- **Negative regression:** no behaviour change.
- **Re-verified:** `zoneLabelCheck` is still exported at
  `spatial-nutrients-spray-health.ts:931` and still delegates to
  `checkApplicationLabel` (`:953`); the only other references are comments in
  `work-order-label-checks.ts:273, 353`. The live zone gate is
  `checkZoneSprayBlocks` (`work-order-label-checks.ts:363`), called from
  `registry-work-orders.ts:2041` (source-verified).
- **Fix assessment:** Valid as written; removing the dead helper is safe. Do
  not rewire the zone path to it - `checkZoneSprayBlocks` also applies the
  legal-mirror blocking policy (`BLOCKING_LABEL_REASONS`, `:276-313`), so
  swapping authorities would change which cuts refuse rather than book.

---

## F-11-04 - Low - Resistance season premise differs from the implemented design

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/pests.ts#projectResistanceTrajectory`
  (`:1192`), `src/farmbench/engine/agronomy.ts#fieldMoaResistance` (`:617`).
- **Why:** `projectResistanceTrajectory` is a hypothetical multi-season
  calculator with no settlement consumer; the settled resistance is rebuilt
  from completed work by `fieldMoaResistance`. This is not a code defect
  (`lat.md/precision-agronomy.md` already documents it), but the testing
  premise that the projection degrades efficacy across the season is wrong,
  so a test written against it would verify the wrong authority.
- **Exact fix:** none in code; write resistance tests against
  `fieldMoaResistance` and `resistanceStampAfterPass`, and keep the
  projection as an advisory-only helper.
- **Positive regression:** a same-mode season raises
  `fieldMoaResistance`; rotation lowers it.
- **Negative regression:** the projection's outputs are unchanged.
- **Re-verified:** `projectResistanceTrajectory` still exists at
  `engine/pests.ts:1192` and calls `resistanceFactorAfterSpray` (`:1218`), while
  the settled authority `fieldMoaResistance` is defined at
  `engine/agronomy.ts:617` and consumed by invariants, alerts and field-work
  (`state/invariants.ts:637`; `observe-alerts.ts:2148`;
  `field-work-resistance.ts:32`) (source-verified).
- **Fix assessment:** Valid as written; this is a test-target correction, not
  a code fix. No regression risk.

---

No Critical findings. The owned-spray resistance, changeover, drift and
safety/PPE loops are correctly implemented and wired.

## New findings (enhancement pass)

### NEW-01 (Medium) Rinsate record cap permanently disables disposal after 24 records

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate`
  (`:718-720`), `MAX_RINSATE_RECORDS` (`:33`).
- **Why:** `disposeRinsate` refuses with `RECORD_CAP_EXCEEDED` once
  `current.rinsate.length >= MAX_RINSATE_RECORDS` (24). Records are appended
  and never pruned or archived, so after 24 disposals (24 machine-days across a
  365-day season) the tool is dead for the rest of the run: neither legal
  cleanup nor illegal disposal can happen again. This is a hard lockout, not
  the retention bound the other caps use (compare the movement ledger, which
  slices, or `MAX_POLLINATOR_NOTICES`, which has the same refusal shape).
- **Exact fix:** treat the cap as retention - keep the newest N records (and
  optionally archive evicted ones), or prune records older than the current
  crop year - instead of refusing new disposals. If refusal is intended, return
  an enabling notice and a way to clear old records.
- **Positive regression:** the 25th disposal succeeds, the oldest record is
  retired/archived, and the same-day id replay still returns
  `ALREADY_CONTAINED`.
- **Negative regression:** the legal path still clears residue and posts one
  balanced ledger entry; the illegal path still rolls detection.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| F-11-01 | Confirmed (source-verified); fix valid with the unregistered-sprayer caveat |
| F-11-02 | Confirmed (source-verified); fix needs improvement (still negative EV) |
| F-11-03 | Confirmed (source-verified); fix valid (remove, do not rewire) |
| F-11-04 | Confirmed (source-verified); test-target correction |
| NEW-01 | New - rinsate record cap lockout |

Counts: confirmed 4, corrected 0, invalidated 0, new 1. Runtime not re-probed.
