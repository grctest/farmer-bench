# Stage 5 — Settlement

Settlement is where the lens must end in cash, receivables, NAV or buyer standing. The premium-bearing IP settlement does post a real, balanced cash entry and reaches NAV, and the malting branch pays a genuine engine-derived contract premium over the feed fallback. Weaker spots: the IP premium amount is caller-capped rather than engine-quoted, contract binding is recorded only on a successful settlement, slot reservations are notice-only, and nothing in this path touches buyer reputation or a receivable.

## What works

- The engine price is resolved from state, not the caller: `settledLotPriceCents` takes `valueCents`/`valueCentsPerUnit`/`settledValueFactor`/`qualityIndex` plus `marketPriceCents` and an extended grade table, caps stale book values at the graded market quote, and ignores caller price marks (`src/farmbench/engine/market-sale-paths.ts:71-192`; `markets-specialty.ts:725-776`). [[lat.md/enterprise-economics#Chains and sale paths]]
- `identityPreservedSettlementCents` (`specialty-contracts.ts:172-191`) has one live caller (`markets-specialty.ts:809`), and its full amount — not a flat commodity amount — is posted by `postSpecialtySettlement` as a balanced `cash` debit / `crop_sales` credit with `finance.cashCents` recomputed from the ledger (`:1051-1085`). `tests/unit/tools/wave-b-premiums.test.ts:155-174,317-344` verifies the ledger cash delta equals `payableCents`, balance holds, and conforming lots pay more than feed lots.
- Malting is genuinely differentiated: absent spec returns `MALTING_SPEC_REQUIRED` with `settlementCents: 0` and `enablingTool` (`:864-887`); in-spec pays `price + 150c/bu`, failed spec pays `feed = price − 40c/bu` via `maltingBarleySettlementCents` (`:905-947`; `market-sale-paths.ts:194-197`).
- A successful bound settlement records `settledLotIds` on the contract and guards duplicates with `ALREADY_SETTLED` (`:648-682,1146-1168`), and consumes the inventory lot with `consumeInventoryQuantity` (`:949-957`).

## What is broken or missing for an AI agent

- **Unbound forgery and negative-discount minting (F-01/F-02)** — see [stage-4-caller-marks.md](stage-4-caller-marks.md): the premium can be paid with no documents, and `discountCents` can be negative. Both corrupt the cash figure that otherwise settles correctly.
- **Premium is caller-capped, not programme-quoted (F-06).** The published `ipPremiumCents` helper (`specialty-contracts.ts:58-69`) is only called from `identityPreservedSettlementCents` with the caller's clamped value; no live caller reads a numeric premium from `SPECIALTY_PROGRAMME_TERMS`.
- **Slot reservation is notice-only (F-10).** `reserveSlot === true` writes a `SPEC-DELIV-…` scheduled row with `amountCents: null` and a counter under `marketSalePaths.directSales` (`:582-606,999-1043`), while settlement merely decrements the reservation or flags `slotWalkIn` (`:1096-1122`). No cash, receivable, penalty or reputation change is attached to a missed or walk-in slot; the comment "records priority intent without cash" is accurate but means the programme's delivery-window trap has no settlement consequence.
- **Buyer standing is untouched (F-10).** `markets-specialty.ts` contains no import of `reputation.ts` and no standing delta; `settledLotPriceCents` supports a `counterpartyScore` input (`market-sale-paths.ts:81-85,123-135`), but the specialty handler never supplies one. Contrast `direct-channels.ts#deliveryWindowStandingDelta` used by direct sales ([[lat.md/marketing-channels#Direct channels]]). The broker-style `settleDueCollections` receivable path (`src/farmbench/engine/marketing-contracts.ts`) is not used here — specialty settlement is immediate cash only, which is defensible but leaves no receivable to observe.
- **Contamination downgrade never reprices the lot (F-09)** — see Stage 4.

## How to fix

- Bind every premium settlement to a signed contract and a state-derived identity; reject negative discounts and caller price/premium marks end-to-end.
- Add `premiumCentsPerBu` to `SpecialtyProgrammeTerms` and use it (or an engine market band) as the premium source.
- Feed `counterpartyScore` from buyer reputation into `settledLotPriceCents` and call the existing standing-delta helper after settlement/delivery; turn slot walk-ins and missed `SPEC-DELIV-…` rows into a priced standing/receivable consequence rather than a counter.
- Route the contamination downgrade into `settledLotPriceCents` and assert the cash difference in a seeded test.

## Evidence

Source-verified: `market-sale-paths.ts:71-192,194-197`; `markets-specialty.ts:582-606,641-682,725-776,787-820,864-957,999-1181`; `specialty-contracts.ts:58-69,172-191`; `scoring.ts:372,477-482`; `wave-b-premiums.test.ts:155-174,317-344`. Grep finds no `reputation`/`standing` reference in `markets-specialty.ts` and no specialty call in `src/farmbench/runner/scripted.ts`. Runtime probe unavailable — see [stage-7-probe.md](stage-7-probe.md). Wiki links: [[lat.md/marketing-channels#Specialty contracts]], [[lat.md/finance#Ledger]], [[lat.md/validity-evidence#Baselines]].
