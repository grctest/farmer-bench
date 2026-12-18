# Findings and fixes - forward-floor farmer

Ranked by severity. Evidence labels: `source-verified (file:line)`, `runtime-probed`,
`committed-artifact`, `historical`.

## P32-F1 - High - The buyer-default marker is written by the seller's own forward shortfall, then haircuts the farm and blacklists an innocent buyer

- Evidence class: `source-verified (src/farmbench/engine/marketing-contracts.ts:1326-1377,863-1039)` +
  `runtime-probed (key helpers)` + `historical (lat.md says no public workflow writes it)`.
- Where: `src/farmbench/engine/marketing-contracts.ts` - writer in the forward delivery
  shortfall block (line 1369), reader in deferred-pay settlement (line 879).
- What: `shortfallQuantity` is the quantity the **farm failed to deliver**. The code adds
  `buyer_default:<contractId>` to `programsState.applications` on that event. At the
  deferred payment day the settlement reads the same marker as proof of a **buyer**
  default: it applies the 50% `BUYER_DEFAULT_HAIRCUT_PCT` to the farm's own receivable,
  blacklists the buyer, drops the buyer's counterparty standing by 25 and records a
  reputation default against them. The appeal path then clears that marker for the buyer
  as if the buyer were at fault.
- Why it matters: the farm is penalised twice for one shortfall (buyback penalty plus half
  its receivable), and a counterparty with a clean record is permanently damaged. It also
  means genuine buyer nonpayment still has no writer, so the documented "buyer default"
  event is unreachable for its stated cause. This is an economic-authority inversion, not
  a cosmetic mismatch.
- Exact fix: split the two meanings.
  - Write `seller_shortfall:<contractId>` (or no marker at all) in the shortfall block;
    the buyback payable already prices the farm's failure.
  - Write `buyer_default:<contractId>` only from a real buyer-nonpayment workflow (for
    example when a deferred payment passes its due day with no cash or a recorded
    buyer refusal), and have the settlement read that marker.
  - Update `appealEvidenceSatisfied`, `clearBuyerDefaultMarkers`, the observation
    (`observe-views.ts`) and any program application parsing to the two distinct prefixes.
- Regression scenario: positive - a farm that short-delivers a deferred-pay contract keeps
  its full delivered receivable, pays the buyback penalty only, and the buyer's standing is
  unchanged; negative - a buyer that refuses payment on the due day triggers the marker,
  the 50% haircut, the blacklist and the appeal path.

## P32-F2 - Low - The basis band is per bushel but applied to any contract unit

- Evidence class: `source-verified (src/farmbench/engine/calibrated-finance.ts:55-58)` +
  `source-verified (src/farmbench/engine/marketing-contracts.ts:592-599)`.
- Where: `FORWARD_TERM_BANDS.basisMaxAbsCentsPerBu` consumed by `signForwardContract`.
- What: the contract unit comes from `crop.base_price.unit`, which can be `lb`, `kg`,
  `bunch`, etc. The 50-cent cap is applied as if the unit were bushels. For a 25 c/lb
  sunflower contract a 50 c/lb basis is twice the price, while for grain it is a modest
  spread.
- Why it matters: the calibrated band is unit-blind, so the effective bound varies by two
  orders of magnitude across crops. It cannot mint an unbounded payable, but it weakens the
  single-authority claim.
- Exact fix: convert the band into the contract's unit with the crop test weight before
  clamping (or refuse basis contracts on non-bushel units with a validation error naming
  `sell_spot`). Store the applied band on the contract for observation.

## P32-F3 - Low - `buyerDefaultKey` is contract-scoped, so it does not follow the buyer across a re-sign

- Evidence class: `source-verified (src/farmbench/engine/marketing-contracts.ts:151-153,486-498)` +
  `runtime-probed`.
- Where: `buyerDefaultKey`.
- What: the key embeds the contract id; a re-sign with the same buyer gets a new id and no
  marker. The re-sign is blocked today by the buyer blacklist, and an appeal clears both
  blacklist and marker, so the current outcome is safe. But the "permanent buyer-default"
  state is carried by the blacklist, not by the named key.
- Why it matters: if the blacklist is cleared by another path, the default marker does not
  follow the buyer, and the named persistence contract is not what enforces it.
- Exact fix: key the marker by buyer (`buyer_default:<buyer>`) or keep both a buyer-scoped
  standing flag and a contract-scoped marker, and make the re-sign check read the
  buyer-scoped one.

## P32-O1 - Info - The collection recovery path is unreachable at the published zero recovery

- Evidence class: `source-verified (src/farmbench/engine/marketing-contracts.ts:158-163,936-967,1012-1035)`.
- Where: `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT`.
- What: `recoverableCents = round(haircut * 0)` is always 0, so `collectionBooking` is always
  empty and the `COLLECTION_PENDING` notice / scheduled collection never occurs. The
  docblock says this is deliberate ("the published default is a permanent 50% loss").
- Why it matters: no defect; recorded so a reader does not treat the collection code as a
  live recovery path. A future positive recovery must be recalibrated with the haircut.
