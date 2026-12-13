# Findings and fixes - 35 contract default appeal farmer

Severity-ranked, source-verified findings. **No runtime probe was run in this batch.** See [verification.md](verification.md).

Counts: **1 High, 4 Medium, 2 Low, 0 Critical.**

---

## High

### Q35-01 - The default-and-appeal loop is unreachable without injected state

- **Evidence class:** source-verified (single-pass reference scan plus live-caller chain).
- **Evidence:** `buyer_default:<contract>` markers are read by deferred-payment settlement (`src/farmbench/engine/marketing-contracts.ts:855-857`), the appeal gate (`src/farmbench/tools/registry/market-channels.ts:368-375`), observation (`src/farmbench/engine/observe-views.ts:1461-1470`) and `appealEvidenceSatisfied` (`marketing-contracts.ts:183-184`), but no code in `src/` writes one. Every test of the haircut, blacklist and appeal injects it into `programsState.applications` (`tests/unit/engine/p0-contracts-integrity.test.ts:170-296`; `tests/unit/engine/markets-lien-buyer-default.test.ts:200-273`). `lat.md/marketing-channels.md` acknowledges that buyer nonpayment is not reachable end-to-end.
- **Why it matters:** the 50% haircut, the blacklist and the appeal gate can never occur in a real 365-day run, so this lens's core mechanic is untestable in play and `appeal_contract_default` always returns "buyer is not blacklisted".
- **Exact fix:** either implement a buyer-nonpayment event that writes the marker (and let the existing haircut/blacklist/appeal path run), or remove the marker/haircut/blacklist/appeal surface and its observation fields. Do not leave a documented but unwritable path.
- **Positive regression:** a real action produces a default, a haircut, a blacklist and a successful evidence-backed appeal.
- **Negative regression:** without the marker nothing is blacklisted or haircut.

---

## Medium

### Q35-02 - The collection delay and `settleDueCollections` are dead

- **Evidence class:** source-verified (live-caller chain plus scan).
- **Evidence:** a collection is booked only when `recoverableCents = round(haircut × BUYER_DEFAULT_COLLECTION_RECOVERY_PCT) > 0` (`marketing-contracts.ts:921-948`), and the recovery percentage is 0 (`:163`). `kind: 'collection'` is written only there, so `settleDueCollections` (`:323-371`) never settles anything. The checked-in test `tests/unit/engine/p0-contracts-integrity.test.ts:170-213` asserts no later recovery.
- **Why it matters:** `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` changes no cash timing; the haircut is an immediate permanent loss, and the function the prompt names is never on a default path.
- **Exact fix:** set a non-zero recovery share and let the delayed collection post, or delete the collection branch, the delay constant and the notice and document the immediate permanent haircut.
- **Positive regression:** the delayed collection (if kept) recovers exactly `recoveryPct × haircut` after exactly the delay.
- **Negative regression:** the initial reduced receipt is unchanged.

### Q35-03 - The appeal is always granted; the seeded review draw is unused

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** `const granted = true;` (`market-channels.ts:332`) after a seeded `uniform` draw (`:318-331`) that is returned as `reviewDraw` (`:431`). The evidence gate (`:295-306`) is real, but once it passes the outcome is certain.
- **Why it matters:** the returned draw implies a review that never happens; an agent may believe a marginal appeal could fail when it cannot.
- **Exact fix:** use the draw against a published threshold (and document the odds) or remove it; set `granted` from the actual decision.
- **Positive regression:** the outcome is a pure function of evidence plus the published odds.
- **Negative regression:** an uncorroborated appeal is still denied without a fee.

### Q35-04 - A score-band blacklist has no appeal path

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** `buyerStandingBlock` distinguishes a persisted-list blacklist (appealable) from a reputation-band blacklist (not appealable, points at `get_market_standing`) (`src/farmbench/engine/buyer-standing.ts:130-176`); `appeal_contract_default` requires the buyer to be in `blacklistedBuyers` (`market-channels.ts:285-294`).
- **Why it matters:** the tool is described as "Appeal a blacklist", but one of the two blacklist causes cannot be appealed.
- **Exact fix:** accept band-blacklisted buyers (with evidence) or rename/document the tool as list-only and surface the distinction in observation.
- **Positive regression:** a buyer blacklisted by band can either appeal or is told why not in observation.
- **Negative regression:** a non-blacklisted buyer is still refused.

### Q35-05 - Seller shortfalls write buyer-default counters and reputation

- **Evidence class:** source-verified (live-caller chain plus test source).
- **Evidence:** the shortfall branch increments `marketSalePaths.defaults` and calls `recordDefaultReputation(next, contract.buyer, ...)` (`marketing-contracts.ts:1382-1407`), and `restoreDefaultReputation` treats `defaults > 0` as appealable evidence (`:195-225`). `tests/unit/engine/p0-contracts-integrity.test.ts:139-170` expects the shortfall to write a `buyer_default:` marker, which source does not.
- **Why it matters:** the buyer-side counters mix the farm's failure with the buyer's, and the test/source pair disagrees.
- **Exact fix:** separate `sellerShortfalls` from `buyerDefaults`, key reasons explicitly, and align the test.
- **Positive regression:** a seller shortfall changes only the seller-side counter.
- **Negative regression:** the buyback cash still posts.

---

## Low

### Q35-06 - The appeal fee is an unnamed magic number

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** `const feeCents = 25_000;` (`market-channels.ts:307`) with no exported constant and no fee-band row (`marketing-contracts.ts:57-90`).
- **Why it matters:** the agent cannot see the appeal price in observation before calling, and the value duplicates other unrelated 25,000-cent fees (e.g. `WAIVER_REQUEST_FEE_CENTS`).
- **Exact fix:** export a named `CONTRACT_APPEAL_FEE_CENTS`, add it to the fee-band menu, and reuse it in the tool.
- **Positive regression:** the fee appears in the readout and matches the ledger.
- **Negative regression:** an insufficient-cash appeal still returns `INSUFFICIENT_FUNDS`.

### Q35-07 - No 365-day evidence

- **Evidence class:** source-verified (checked-in artifact plus test source).
- **Evidence:** `docs/reference/scripted-year-baseline.json` (seed 1, 365 days) has no default-and-appeal scenario; unit coverage requires an injected marker and was not run in this batch.
- **Why it matters:** the prompt's full-season claim has no regression protecting it, and with Q35-01 it cannot be produced in a real run.
- **Exact fix:** after Q35-01, add a scripted scenario with a real default and an appeal.
- **Positive regression:** the artifact records the haircut, blacklist, appeal fee and restored standing.
- **Negative regression:** existing reference scenarios stay unchanged.
