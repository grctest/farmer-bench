# Findings and fixes — beekeeper pollination contract

Ranked Critical / High / Medium / Low. Every finding is source-verified; no
runtime probe was performed. Counts: **Critical 0 · High 1 · Medium 1 · Low 4**.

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

**Positive regression:** offer for a pumpkin field with 4 required hives and
`hiveCount=4`; accept; run a bloom window with good forage; settled total equals
the disclosed expectation (or exactly `fee × 4` under option a).

**Negative regression:** same setup with `forageScale = 0.4`; assert the agent
sees a reduced expectation rather than discovering it only in the settlement
note, and that the paid amount equals the disclosed figure.

---

## BK-3 (Medium, source-verified) — Cancellation forfeits the deposit but reports no fee

**File / symbol:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`
(`cancel_contract`, `265-317`).

**Why:** Acceptance posts a 25% booking deposit
(`apiary-booking-fee.ts:2`; `registry-apiary-contracts.ts:438-509`). Cancellation
returns `cancellationFeeCents: 0` and `feePolicy: 'none'`
(`registry-apiary-contracts.ts:309-315`) without reversing that ledger entry or
reporting it as forfeited. Cash and `custom_work` stay changed.

**Exact fix:** On cancel, post a reversing entry (debit `custom_work`, credit
`cash`) for `contract.feeDepositCents`, or, if the deposit is intentionally
non-refundable, return `forfeitedCents: contract.feeDepositCents` and a
`feePolicy: 'deposit_forfeited'` and document it in the tool description.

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
