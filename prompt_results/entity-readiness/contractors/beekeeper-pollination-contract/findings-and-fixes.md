# Findings and fixes — beekeeper pollination contract

Ranked Critical / High / Medium / Low. Every finding is source-verified; no
runtime probe was performed. Counts: **Critical 0 · High 1 · Medium 1 · Low 4**
(original). Enhancement pass: **Critical 1 · High 1 · Medium 2 · Low 4**; see
[Enhancement pass summary](#enhancement-pass-summary).

---

## BK-2 (High, source-verified) — Quoted per-hive fee is not the settled fee

**File / symbol:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`
(accept), `src/farmbench/engine/bees.ts#createApiarySystem` (settlement,
`1637-1682,1739-1776`).

**Why:** `accept_contract` publishes and stores `feeCentsPerHive`
(`registry-apiary-contracts.ts:182-185,456`) and a `settlementRisk`, but Night
pays `feeCentsPerHive × fulfilledColonies × feeFactor` where
`feeFactor = (1 − fallout.feeDockShare) × forageScale × coverage × settlementRiskFactor`
(`bees.ts:1637-1667`), then subtracts the 25% deposit (`1650-1676`). `forageScale`
has a floor of 0.4 (`bees.ts:1636`) and `coverage = fulfilled/required`
(`1637-1640`). An agent that budgets `fee × hiveCount` can be paid less than
half of it for a fully delivered contract, and none of these multipliers except
the risk label is disclosed at offer time.

**Exact fix:** Either (a) pay `feeCentsPerHive × hiveCount` on delivery and
price forage/fallout through separate line items, or (b) add
`expectedSettlementCents` / `minSettlementCents` and an itemized
`{coverage, forage, fallout, risk}` breakdown to the offer and to
`accept_contract`'s response, and document that the per-hive figure is a
ceiling. Keep the deposit as an explicit prepayment line.

**Re-verified (enhancement pass):** `bees.ts:1636-1667` (forage floor 0.4,
coverage, risk factor, fee factor), `bees.ts:1649-1676` (deposit applied,
`nightPayable = max(0, settlement - deposit)`), `bees.ts:1739-1776` (income
posting), `registry-apiary-contracts.ts:178-185` (bid factor). Confirmed.
Precision note: the 25% booking amount is posted at acceptance as a
`cash` debit / `custom_work` credit (`registry-apiary-contracts.ts:490-509`);
per `ledger.ts:371-373` a cash debit **increases** cash, so it is an advance
received, not a cost already paid. The finding holds: the quote is a ceiling,
and because `nightPayable` floors at zero the farm keeps at least the advance
even when `feeFactor` prices the delivery below it - the invariant
(`invariants-livestock.ts:579-604`) validates `settlementCents` only, never
the cash actually moved.

**Positive regression:** offer for a pumpkin field with 4 required hives and
`hiveCount=4`; accept; run a bloom window with good forage; settled total equals
the disclosed expectation (or exactly `fee × 4` under option a).

**Negative regression:** same setup with `forageScale = 0.4`; assert the agent
sees a reduced expectation rather than discovering it only in the settlement
note, and that the paid amount equals the disclosed figure.

---

## BK-3 (Medium -> Critical, source-verified; canonical F100-03) — Cancellation keeps the 25% booking advance but reports no fee

**File / symbol:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`
(`cancel_contract`, `265-317`).

**Why:** Acceptance posts a 25% booking deposit
(`apiary-booking-fee.ts:2`; `registry-apiary-contracts.ts:438-509`). Cancellation
returns `cancellationFeeCents: 0` and `feePolicy: 'none'`
(`registry-apiary-contracts.ts:309-315`) without reversing that ledger entry or
reporting it as forfeited. Cash and `custom_work` stay changed.

**Correction (enhancement pass):** the direction in the original text is
inverted. Acceptance posts `cash` debit / `custom_work` credit
(`registry-apiary-contracts.ts:490-509`) and `custom_work` is an income account
(`ledger.ts:84`); because `cash` is an asset, a debit increases it
(`ledger.ts:371-373`). The farm therefore **receives** the 25% advance; it does
not pay it. `cancel_contract` deletes the contract and its seams
(`registry-apiary-contracts.ts:297-316`) and reverses nothing, and the deleted
contract is what the `feePosted` (`:424-437`) and `DUPLICATE_YEAR` (`:352-364`)
guards inspect, so the same offer can be accepted again while its window is
still in the future. Each accept/cancel cycle raises cash and income with no
delivered service. This is the same root cause as canonical `F100-03`
(agent-readiness-v6/pollination-service-apiary, graded Critical "money mint").
Re-graded Medium -> Critical: it is repeatable and mints cash, not merely a
misleading payload. The accept path's own `INSUFFICIENT_FUNDS` gate on
`cashCents < feeDepositCents` (`:441-450`) contradicts the receipt posting and
must be reconciled in the same fix.

**Exact fix:** On cancel, post a reversing entry (debit `custom_work`, credit
`cash`) for `contract.feeDepositCents`, or, if the deposit is intentionally
non-refundable, return `forfeitedCents: contract.feeDepositCents` and a
`feePolicy: 'deposit_forfeited'` and document it in the tool description.

**Fix assessment:** Valid as written for the reversal leg (the proposed
`custom_work` debit / `cash` credit exactly reverses the actual accept posting),
but incomplete: it does not stop the repeat cycle. **Improved fix:** post the
reversal at most once (once-key on the contract id) and keep a retained
cancelled marker, or mark the contract `status: 'cancelled'` instead of deleting
it, so `feePosted`/`DUPLICATE_YEAR` still see it; also remove or re-justify the
cash gate at `:441-450` once the direction is settled. Regression scenarios as
below, plus: after cancel, a second accept of the same offer in the same year
is rejected. Under the corrected direction, the refund scenario asserts cash
and `custom_work` are both **reduced** by the advance after the reversal (not
restored), or that the payload reports the retained amount.

**Positive regression:** record cash, accept, cancel same day, assert cash is
restored (refund) or the payload reports the forfeited amount (non-refundable).

**Negative regression:** cancel after a settled contract is rejected and no
ledger entry is posted.

---

## BK-1 (Low, source-verified) — Stale symbol reference in the prompt/design

**File / symbol:** `src/farmbench/engine/bees.ts#pollinationOffers` (cited) vs
`src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers`
(private, line 69).

**Why:** The offer generator is not in `bees.ts` and is not exported; only
`activePollinationContractColonyIds` (`bees.ts:751`) is. A reader following the
design map lands on a missing symbol.

**Exact fix:** Move the offer builder to `bees.ts` and export it, or update every
reference to `registry-apiary-contracts.ts#pollinationOffers`.

**Re-verified (enhancement pass):** `registry-apiary-contracts.ts:69` still
declares `function pollinationOffers` (not exported); `bees.ts` has no such
symbol. Confirmed Low.

**Positive regression:** a type-checked import of `pollinationOffers` from the
documented module resolves.

**Negative regression:** importing it from `bees.ts` fails.

---

## BK-4 (Low, source-verified) — Settlement risk-mismatch note fires for every delivered contract

**File / symbol:** `src/farmbench/engine/bees.ts#createApiarySystem`
(`1691-1693,1721-1725`).

**Why:** `riskMismatch` tests whether the free-text `deliveryBasis` contains the
structured `settlementRisk` label. `deliveryBasis` is prose ("N colonies
flowered …"), so it never contains labels such as "crop in bloom"; every
delivered contract gets the "offered settlement risk differs" note.

**Exact fix:** Compare a structured risk code recorded on the contract (or a
boolean `riskMatched` set at acceptance), not the delivery prose.

**Re-verified (enhancement pass):** `bees.ts:1691-1693` still builds
`riskMismatch` from `!deliveryBasis.includes(contract.settlementRisk)`, and
`deliveryBasis` (`:1683-1690`) contains no risk label; `:1717-1725` attaches the
note. Confirmed Low.

**Positive regression:** a crop-in-bloom delivery produces no mismatch note.

**Negative regression:** a contract whose recorded risk genuinely differs
(e.g. "projected bloom" but no flowering overlap) still produces the note.

---

## BK-5 (Low, source-verified) — Apiary seams persist after contract settlement

**File / symbol:** `src/farmbench/engine/bees.ts#createApiarySystem`
(seam cleanup `1832-1838`), `src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection`
(`1166`).

**Why:** Seams are removed only for winter-lost colonies. After `endDay`
settlement the seam still maps the colony to the old field, so observation can
report a field assignment for a rental that has ended.

**Exact fix:** At settlement, filter `apiarySeams` for colonies in the settled contract.

**Re-verified (enhancement pass):** the only seam cleanup is
`bees.ts:1832-1838`, keyed on `removedColonyIds` (winter loss); settlement
(`:1564-1727`) removes nothing, and `apiary-quality.ts:1166-1168` still reads the
seam by colony id. Confirmed Low. Note the complementary cancel defect in
NEW-02: cancellation deletes the whole seam rather than restoring it.

**Positive regression:** after settlement the apiary observation shows no field
assignment for those colonies.

**Negative regression:** during the window the seam is still present.

---

## BK-6 (Low, source-verified) — Implementation-note drift

**File / symbol:** prompt "Current implementation notes" vs
`src/farmbench/engine/apiary-booking-fee.ts:2` and
`src/farmbench/engine/bees.ts:466-483`.

**Why:** The note says "No fee posts at acceptance" and "risk strings do not
price the fee". Current source posts a 25% deposit at acceptance and applies
`POLLINATION_SETTLEMENT_RISK_FACTORS` at settlement.

**Exact fix:** Update the note to describe the deposit and risk pricing.

**Positive regression:** the note matches the code paths above.

**Negative regression:** a grep of `POLLINATION_BOOKING_FEE_SHARE` and
`pollinationSettlementRiskFactor` finds live callers, contradicting the note.

**Re-verified (enhancement pass):** live callers exist
(`registry-apiary-contracts.ts:7,438-440`; `bees.ts:1641-1648`) and a 25%
posting is made at acceptance (`registry-apiary-contracts.ts:490-509`).
Confirmed Low.

---

## New findings (enhancement pass)

## NEW-01 (Medium, source-verified) — Nectar-season fallback offer is undeliverable by construction

**File / symbol:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers`
(`204-217`), `#manageApiaryContracts` (seam write `477-489`),
`src/farmbench/engine/bees.ts#createApiarySystem` (delivery count `1573-1597`).

**Why:** When no pollination-sensitive stand yields a bloom window, the offer is
`POLL-<year>-<startDay>-<endDay>` with no `fieldId` (`registry-apiary-contracts.ts:204-217`).
`accept_contract` writes a seam only when `offer.fieldId !== undefined`
(`:477-489`), and settlement counts a colony as delivered only when its seam maps
it to a field whose stand is flowering (`bees.ts:1573-1597`). A fieldless
contract therefore always settles as `booking` with zero delivered colonies:
the agent reserves living colonies for the whole window and gets no pollination
while the 25% booking amount is posted.

**Exact fix:** Do not publish a pollination offer with no field. Either return
`[]` when `bloomWindows` is empty, or mark the fallback explicitly
`bookingOnly: true` with a disclosure that it buys no pollination service, and
exclude it from `accept_contract` unless the agent opts in. If a fallback
pollination service is intended, seam the colonies onto a real forage field and
count delivery from that field's bloom.

**Positive regression:** with a flowering pollination-sensitive stand the offer
carries `fieldId` and a delivered settlement has `fulfilledColonies > 0`.

**Negative regression:** with no sensitive stand, `offers` returns no
accept-able pollination contract (or an explicit booking-only payload), and no
colony is reserved by a contract that cannot deliver.

---

## NEW-02 (Medium, source-verified; canonical F100-04 NEW-01) — Cancelling a contract deletes the whole colony seam, not just the contract's field binding

**File / symbol:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`
(cancel filter `297-300`; accept upsert `477-489`),
`src/farmbench/tools/livestock/registry-apiary-upkeep.ts#upsertApiarySeam`
(`96-113`), `src/farmbench/engine/state/foundation-seams.ts#ApiarySeamState`
(`454`).

**Why:** At accept the handler overwrites only `fieldId` on an existing seam
(`:477-489`). At cancel it filters out every seam whose `colonyId` belongs to the
contract (`:297-300`), discarding `standPlanId`, `standId`, `waterCheckPassed`,
`siteKind` and the pre-contract `fieldId` that other tools persisted through
`upsertApiarySeam` (`registry-apiary-upkeep.ts:84-91,96-113`). The colony loses
its siting and briefing record as a side effect of cancelling. The same root
cause is reported as NEW-01 under canonical `F100-04`
(agent-readiness-v6/pollination-service-apiary).

**Exact fix:** Record the prior seam (or just the prior `fieldId`) on the
contract at accept and restore it on cancel; if no prior seam existed, clear
only the `fieldId` the contract set. Never drop non-contract seam attributes.

**Positive regression:** a colony with `standPlanId` and `waterCheckPassed`
accepts then cancels; the seam still carries those fields and only the contract
field binding is reverted.

**Negative regression:** after cancel, `rentedHivesForField` no longer credits
the colonies to the field and `activePollinationContractColonyIds` excludes them.

---

## Enhancement pass summary

| ID | Disposition |
| --- | --- |
| BK-2 | Confirmed (High; source-verified) - quote is a ceiling; deposit-direction note corrected |
| BK-3 | Corrected (Medium -> Critical) - advance is received, not paid; repeatable accept/cancel; canonical F100-03 |
| BK-1 | Confirmed (Low; source-verified) |
| BK-4 | Confirmed (Low; source-verified) |
| BK-5 | Confirmed (Low; source-verified) |
| BK-6 | Confirmed (Low; source-verified) |
| NEW-01 | New (Medium; source-verified) - undeliverable fallback offer |
| NEW-02 | New (Medium; source-verified) - cancel wipes the whole seam; canonical F100-04 NEW-01 |

Counts: confirmed 5, corrected 1, invalidated 0, new 2. Runtime not re-probed
(no dispatcher probe authorized; fixed setup seed 42, current ruleset, "standard
diversified farm", 365 days).

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-APIARY-DEPOSIT` - Pollination deposit refunded once on cancel; re-accept refused. Source: `tools/livestock/registry-apiary-contracts.ts`. Test: `tests/unit/engine/enh-apiary-deposit.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
