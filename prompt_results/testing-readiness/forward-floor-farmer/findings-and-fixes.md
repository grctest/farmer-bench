# Findings and fixes

Ranked by severity for the forward-floor strategy. Evidence is source-read
only; runtime behaviour was not re-probed.

## F1 - MEDIUM - the buyer-default marker has no writer

- **Where:** reads at `src/farmbench/engine/marketing-contracts.ts:183`,
  `:316`, `:856`; consumer branch `:913-1018`; documented in
  `lat.md/marketing-channels.md#Forward contracts and collections`.
- **What:** no workflow appends `buyer_default:<contractId>` to
  `programsState.applications`, so `BUYER_DEFAULT_HAIRCUT_PCT` (0.5), the buyer
  blacklist and the `BUYER_DEFAULT` notice are unreachable. The strategy's
  expected permanent haircut and the re-sign refusal cannot occur.
- **Fix:** either implement the buyer-default producer (a deferred-pay
  nonpayment event that writes the marker before collection) or mark the
  haircut path as not-yet-reachable in the prompt/bench expectations. The
  settlement branch itself is correct and can stay.

## F2 - LOW - the prompt names a symbol that does not exist

- **Where:** prompt section 4 cites
  `src/farmbench/engine/reputation.ts#buyerStanding`.
- **What:** `reputation.ts` has no `buyerStanding` export (its exports include
  `recordDefaultReputation`, `reputationTermsMultiplier`,
  `reputationPriceMultiplier`). The live `buyerStanding` is the apiary honey
  buyer function in `src/farmbench/engine/apiary-quality.ts:497`, and regulator
  standing is in `src/farmbench/engine/buyer-standing.ts`.
- **Fix:** correct the prompt's symbol reference so the audit grounds on the
  real authority.

## F3 - LOW - engine-level ignored-arg echo only covers min-price/basis

- **Where:** `src/farmbench/engine/marketing-contracts.ts:560-599` versus
  `src/farmbench/tools/registry/markets.ts:620-661`.
- **What:** `signForwardContract` reports an ignored floor/basis only for the
  types that consume them; other types silently drop the keys. The tool layer
  merges them into `ignoredArgs`, and the dispatcher discloses rejected price
  keys (`src/farmbench/runner/dispatcher.ts:162-198`), so the public path is
  covered. A second direct engine caller would not be.
- **Fix:** echo unused floor/basis keys inside `signForwardContract` too.

## F4 - INFO - a seller shortfall docks standing but allows re-signing

- **Where:** `src/farmbench/engine/marketing-contracts.ts:1373-1407`,
  `:486-491`.
- **What:** walking away docks counterparty standing and records a default
  reputation hit, raising future shortfall adders via `termsMultiplier`
  (`:1316-1322`), but it does not blacklist the buyer and the buyer can be
  re-signed immediately. This matches the documented intent; it just means the
  "re-sign with the same buyer" half of the test has no hard refusal.

## Verified paths (no finding)

- Term-band clamp and `ignoredArgs`:
  `src/farmbench/engine/calibrated-finance.ts:53-56`,
  `src/farmbench/engine/marketing-contracts.ts:565-599`,
  `src/farmbench/tools/registry/markets.ts:620-661`.
- Dispatcher ignored-arg disclosure:
  `src/farmbench/runner/dispatcher.ts:162-198`, `:986`.
- Receivable truth: `src/farmbench/engine/marketing-contracts.ts:536-621`,
  `:854-907`, `:1295`, `:1463-1471`.
