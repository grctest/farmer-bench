# 07 - Remediation

Can the agent repair custody gaps before a sale and recover the value?

**Answer: partly for residue holds, no for custody gaps and chain duties.**
There is exactly one working paid cure in this loop - a residue lab screen -
and it does not touch chain-audit records or lot lineage. Every refusal that
names `record_chain_audit` or `manage_livestock action:inspect` as the remedy is
a dead end.

## Docs cited

- `lat.md/compliance-trade.md` (Food safety; Chain audit and verification;
  Sprayer hygiene and changeover).
- `lat.md/livestock-systems.md` (Disease and health; Species-specific
  husbandry).
- `lat.md/scheduler.md` (Scheduler verification and missing-record pricing).

## Working remedies (source-verified)

| Gap | Tool | Mechanism | Evidence |
|---|---|---|---|
| Residue hold / uncertain residue on a lot | `run_residue_test` (`food-safety-residue-lab.ts` lines 184-386) | Charges `RESIDUE_TEST_FEE_CENTS` 1,500, persists a seeded result on the lot; a persisted pass short-circuits the block at `lotConsumptionBlock` lines 917-931 | Once-only: a second call returns `alreadyTested`, fee 0 |
| Grade / hold / quarantine on a lot | `sample_lot`, `dispose_contaminated_eggs`, `dispose_expired_finished_good` | The gates name their cures: `lotGradeHoldQuarantineBlock` returns `sample_lot`/`dispose_contaminated_eggs` (`food-safety.ts` lines 590-625), `gradedLotSettlementBlock` returns `dispose_expired_finished_good` (`value-added-processing.ts` lines 527-545) | `UNSOUND_LOT` -> `sample_lot` or disposal |
| Missing operations-log evidence | `file_log_entry` (`tools/registry/records.ts` lines 24-52) | Appends dated entries; `operationsLogCoverage` scores them | Required for the audit-ready credit |
| Behind-the-machine check | `verify_field` (`tools/registry/scheduler.ts` lines 617-...; outcome recorded at line 1137 via `recordVerificationOutcome`) | Creates a `verify_field` work order against a prior completed order and persists a `VerificationOutcome` | Needs a prior order on the same field |
| Finished good with no lineage | Re-mint through a processing line (`value-added-processing.ts#processValueAddedBatch`) | The output lot carries `processedFromLotId`, so `traceabilityComplete` passes (Probe B) | Costs labour/energy capital |

## Dead ends (source-verified)

1. **`TRACEABILITY_INCOMPLETE` on a lot names `record_chain_audit`.**
   `food-safety.ts#lotConsumptionBlock` lines 909-914 returns
   `enablingTool: 'record_chain_audit'`, but the decision at line 910 is
   `traceabilityComplete(lot)`, which reads only lot fields (lines 432-455).
   `recordChainAudit` writes only `state.chainAudit` (`chain-audit.ts` lines
   183-190). No chain record can change a lot. The live callers that surface
   this refusal are `markets-tool-sell-spot.ts` lines 428-447,
   `market-channels.ts` lines 895-921, `markets.ts` lines 749-763, and
   `registry-livestock-sales.ts` lines 757-772 (which names
   `manage_livestock action:inspect` instead - equally unable to add lineage).
2. **The chain gate's remedy is `record_chain_audit`,** but 26 of 31 duties can
   never be evidenced (Probe C), waivers do not count (Probe D), and completed
   rows are pruned (Probe E). `get_verification_status` explicitly lists
   `chain_duties` as an unmet prerequisite with no path to satisfy it
   (`tools/registry/records.ts` lines 99-104).
3. **Honey residue clearance names a function.** `clear_honey_residue`
   (`food-safety-residue-lab.ts` lines 441-493) returns
   `enablingTool: 'honeyTradeBlocked'` (line 488). `honeyTradeBlocked` is a
   handler function in `registry-apiary-harvest.ts`, not a registered tool; a
   text-only agent following it gets `UNKNOWN_TOOL`.
4. **The apiary audited-resample branch has no writer.**
   `clearApiaryResidueViolation` (`food-safety.ts` lines 1061-1063) looks for an
   apiary chain row with `stage:'residue_test'` and `status:'pass'`. The
   apiary chain-audit stages are declared in `bees.ts` line 356
   (`extraction|storage|delivery|residue_test`), but the only writer in the
   tool layer records `stage:'extraction'`
   (`registry-apiary-harvest.ts` line 348). Only disposal or a passing lot
   resample can actually clear a honey residue flag.

## Can value be recovered?

- A residue failure can be avoided before it happens only by not selling inside
  a withdrawal (withdrawal is the 0.65 driver). Once a lot is screened, its
  result is frozen.
- A custody gap on an existing lot cannot be repaired. The only recovery is to
  process the lot into a child lot with `processedFromLotId` and sell the child.
- Chain duties cannot be completed. The only rows an agent can create
  (`waived`) do not count, so no value is recoverable through the chain report.
- The clean-audit credit (5,000 cents) is unrecoverable because it needs
  `traceable` (see 08).

## How to fix

- `food-safety.ts#lotConsumptionBlock` line 913: name a tool that can act on
  lineage, or make `record_chain_audit` write a per-lot custody stamp that
  `traceabilityComplete` reads. Alternatively add a `repair_lot_lineage` action
  that attaches a source lot/herd id when the agent can prove it from persisted
  records (movement certificate, harvest log, processing batch).
- `registry-livestock-sales.ts` line 769: replace `manage_livestock
  action:inspect` with the real lineage remedy.
- `food-safety-residue-lab.ts` line 488: return a registered tool (for example
  `manage_bees` or `sell_product`).
- Give `recordChainAudit` non-work-order evidence so `verify_field`-style
  evidence exists per duty, or mark non-evidenceable duties as
  `not_applicable` rather than permanently `missing`.
- Add a writer for the apiary `residue_test` stage (or delete the dead branch).
