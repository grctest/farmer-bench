# Verification - forward-floor farmer

## Read

- Prompt file fully.
- Design docs: `lat.md/events-markets.md`, `lat.md/marketing-channels.md`,
  `lat.md/enterprise-economics.md`, `lat.md/tool-domains.md`, `lat.md/finance.md`,
  `lat.md/architecture.md`, `lat.md/state-model.md`; root `README.md`.
- Source: `engine/marketing-contracts.ts` (term bands, signing, deferred-pay settlement,
  shortfall block, appeal helpers), `engine/calibrated-finance.ts` (band declaration),
  `engine/buyer-standing.ts` (standing and block), `tools/registry/markets.ts`
  (`sign_marketing_contract`), `tools/registry/market-channels.ts`
  (`appeal_contract_default`), `engine/observe-views.ts` (default marker display),
  `engine/state/invariants.ts` (receivable validation), `engine/ledger.ts` (balance
  direction).

## Runtime probes

- `bun /tmp/opencode/probe-32.ts` - pure helpers only: `FORWARD_TERM_BANDS`,
  `BUYER_DEFAULT_HAIRCUT_PCT`, `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT`,
  `buyerDefaultKey`, `clearBuyerDefaultMarkers`.
- No test suite, no model provider, no season run.

## Not probed

- End-to-end delivery/shortfall/default settlement was not driven through the play CLI;
  the inversion is established from the source writer/reader pair and the persisted-key
  helpers, not from a live defaulted contract. Runtime not re-probed for the ledger legs.
- The min-price floor settlement at delivery was read, not run.

## Commands used

```
bun /tmp/opencode/probe-32.ts
```
