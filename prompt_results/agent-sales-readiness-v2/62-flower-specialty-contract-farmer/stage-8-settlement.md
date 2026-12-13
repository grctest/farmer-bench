# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the florist value actually landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

- Probe command (intended): `bun run farmbench smoke --seed 1` plus the scripted loop
  twice - once with state-derived inputs, once with forged caller inputs - and diff cash,
  receivables, NAV, standing and inventory.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only). The ledger legs below are read
  from the posting code.

## Source symbols inspected

- `markets-specialty.ts:1079-1097` (programme resolution and flower programme gate),
  :1149-1168 (gates and `usesPersistedGates`), :1237-1248 (`passedSpec`, identity
  write-back), :1275-1327 (engine price), :1352-1417 (amount, premium, shortfall,
  payable), :1611-1649 (posting call), :1754-1917 (`postSpecialtySettlement`).
- `specialty-contracts.ts#identityPreservedSettlementCents` (:358-377),
  `#contractSettlementCents` (:204-218).
- `market-sale-paths.ts#settledLotPriceCents` (:474-710).
- `market-system.ts#applyDeliveryWindowMisses` (:1026-1134).
- `observe-alerts.ts:577-594` deadline exposure.

## Verdict: mint defect

Works:

- Settlement consumes a real inventory lot (`consumeInventoryQuantity`, :1564-1570 and
  :1613-1619), caps quantity at the lot (:996), and posts a balanced cash/crop_sales
  ledger entry with `finance.cashCents` rebalanced from the ledger (:1800-1822). No
  caller price can raise the quote.
- `ALREADY_SETTLED` prevents the same lot settling twice against one contract
  (:1039-1045).
- The florist grade gate and unit/crop gate are real (:1086-1147).

Broken:

- **Premium without a contract (F62-01).** `sample_lot` persists a derived identity
  carrying `programmeId: "florist_recurring"` on the lot and field (:674-680, :156-188).
  At settlement, `programmeId` resolves from `lot.specialtyIdentity ?? fieldIdentity`
  when no contract is supplied (:1079-1085), `usesPersistedGates` becomes true
  (:1157-1161), and `ipPremiumCentsPerBu` is the full 18c/bunch (:1363-1368) added by
  `identityPreservedSettlementCents` (:1384-1389). No documents, slot, committed
  quantity or shortfall are involved. A caller can also name the programme via
  `contractKind` once any identity field exists (:1059, :1084).
- **No receivables or standing.** The florist settlement posts cash only; it never
  writes a buyer-standing delta or a receivable. A missed delivery leaves standing
  unchanged (stage 4/5).
- The premium is added on top of a `settledLotPriceCents` price that may already be the
  lot's own value; the published premium is not compared against a programme-specific
  quote, so its size is a table constant rather than a market spread.

Fix:

- Gate any programme premium on a signed contract record, and require the contract's
  documents at settlement regardless of how the programme id was resolved.
- Charge/renew on the contract clock and move buyer standing on deliver/miss.
- Price the florist premium from a published spread over the graded flower quote and
  cap it like the IP premium.

Findings: F62-01, F62-04, F62-05.
