# Findings and fixes — pollination-service apiary (100)

Ranked per prompt §6. Resolved prompt items (F100-01 revenue direction,
F100-02 cancel routing) are re-verified in stage docs and not re-reported.

## F100-03 — Critical: accept→cancel keeps the deposit; loop mints cash

- **Evidence (source-verified):** accept posts a 25% booking deposit from the
  renter (debit cash / credit custom_work, cash synced —
  `registry-apiary-contracts.ts:490-521`). Cancel removes the contract and its
  seams with **no ledger reversal, no tombstone, no standing hit**
  (`:265-317`, `cancellationFeeCents:0, feePolicy:'none'`). Offers are then
  recomputed from the empty contract list (`:158-162`), the `DUPLICATE_YEAR`
  guard finds no prior posting (`:424-437`), and the same colonies can be
  re-accepted for a fresh deposit. Contract actions bypass the apiary chore
  cap (`DIRECT_CHARGE_CHORE_ACTIONS` excludes them,
  `registry-livestock-bees.ts:45-56`; contract routing goes direct,
  `apiary.ts:20-27`). The only committed cancel test uses a deposit-free
  fixture (`contractors-beekeeper-pollination-contract.test.ts:137-159,338-355`),
  so this path is untested. Repeatable cash creation with no service
  delivered meets the Critical definition (money mint).
- **Exact fix:** in `manageApiaryContracts` cancel branch
  (`registry-apiary-contracts.ts:265-317`): (1) post a reversal —
  debit `custom_work` / credit `cash` for
  `contract.feeDepositCents` — via `postLedgerEntry` and sync
  `finance.cashCents = accountBalanceCents(ledger,'cash')`, mirroring the
  accept posting; (2) retain a tombstone so the year stays taken: keep the
  contract row with a new `status:'cancelled'` (extend the allowed-status
  check in `invariants-livestock.ts:542` and skip settlement recompute for
  cancelled rows), which also makes `pollinationOffers` year-bump (`:159`)
  see it. Report `depositRefundedCents` in result data.
- **Proposed positive regression:** live accept (real offer, 1 hive) →
  cash increases by deposit → `cancel_contract` before window →
  `custom_work` deposit reversed, cash back to pre-accept value, seams gone,
  colonies free, invariants pass.
- **Proposed negative regression:** accept → cancel → accept again same
  year/offer ⇒ second accept returns `DUPLICATE_YEAR` and posts nothing;
  cancel of a settled contract still `VALIDATION_ERROR`.

## F100-04 — High: removing a settled contract's colony breaks invariants

- **Evidence (source-verified):** `assertApiaryContracts` requires every
  contract colony (any status) to exist in `state.apiary`
  (`invariants-livestock.ts:548-558`). Winter loss removes colonies on the
  day-365 night (`bees.ts:1488-1524`) and `disposeColony`/`sellHiveColony`
  remove entries (`bees.ts:1930,1996`); none prune settled contracts (tick
  prunes only seams, `bees.ts:1829-1835`). Next invariant pass throws — a
  harness fault from a finished contract.
- **Exact fix:** scope the existence check in
  `invariants-livestock.ts#assertApiaryContracts` to `status==='accepted'`
  (settled ids are historical; booking recompute still needs their count,
  `:572-576`). Optionally also prune seams in dispose/sell (already done).
- **Proposed positive regression:** settle a pumpkin contract → dispose its
  colony → `assertStateInvariants` passes and a further Night tick completes.
- **Proposed negative regression:** accepted contract referencing a missing
  colony still throws `pollination contract … has an invalid colony`.

## F100-05 — Medium: deposit gate requires cash the farmer is about to receive

- **Evidence (source-verified):** accept returns `INSUFFICIENT_FUNDS` when
  `cashCents < feeDepositCents` (`registry-apiary-contracts.ts:441-450`), but
  the deposit posting debits cash (inflow) at `:497-506`. A broke apiary
  cannot accept the contract that would fund it.
- **Exact fix:** delete the pre-check at `:441-450` (keep the posting); the
  renter-funded deposit needs no farmer cash. If a fee were intended instead,
  flip the ledger sides — but settlement code (`bees.ts:1674-1676`) treats
  rent-out purely as revenue, so removal is the coherent fix.
- **Proposed positive regression:** state with `cashCents=0`, living colonies:
  accept succeeds, cash increases by exactly `feeDepositCents`.
- **Proposed negative regression:** `hiveCount > maxHives` still returns
  `OVER_CAPACITY` and posts nothing.

## F100-06 — Medium: calendar-fallback offers can never deliver

- **Evidence (source-verified):** fallback offers (`POLL-<year>-<start>-<end>`)
  carry no `fieldId` (`registry-apiary-contracts.ts:204-217`); accept stamps
  no seam (`:479` skips), and delivery proof requires a seam field with a
  flowering stand (`bees.ts:1571-1575`). Such contracts always settle as
  25% booking-only with zero yield contribution, undisclosed in the offer.
- **Exact fix:** in `pollinationOffers` fallback branch, either drop the
  field-less offer when the farm has fields, or stamp
  `bookingOnly:true` + disclose in `settlementRisk` that no field delivery is
  possible; mirror the flag into the contract at accept (`:451-474`) and
  surface it in `inspect_contracts`.
- **Proposed positive regression:** fielded bloom offer accepted → seams
  stamped → delivery settlement > booking when bloom overlaps.
- **Proposed negative regression:** field-less fallback offer (if retained)
  is labelled booking-only before acceptance; agent sees it in `offers` data.

## S-01 — Low (shared): §1 design-map files named by the prompt do not exist

`lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`,
`navigation.md`, `plan-prompts.md`, `entity-readiness-implementation.md` are
absent from `lat.md/` (directory listing, source-verified). Fix in the prompt
template (prompts are out of audit scope to modify): point §1 at the files that
exist (`livestock.md`, `tool-plumbing.md`, `tools.md`, …) or restore the files.
