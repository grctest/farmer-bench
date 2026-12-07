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

---

No Critical findings. The owned-spray resistance, changeover, drift and
safety/PPE loops are correctly implemented and wired.
