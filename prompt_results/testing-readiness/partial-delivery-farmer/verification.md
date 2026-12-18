# Verification - partial-delivery farmer

## What was verified

- Read every non-test doc directly under `lat.md/` plus root `README.md`.
- Located the named symbols: `removeHeadAndValue` (`engine/livestock-value.ts`),
  `getBuyerStanding`/`buyerStandingBlock` (`engine/buyer-standing.ts`),
  `reputationPriceMultiplier` (`engine/reputation.ts`), `assertLedgerBalanced`
  (`engine/ledger.ts`), `assertStateInvariants` (`engine/state/invariants.ts`),
  `tool-codes.ts`.
- Probed on seed 1: fractional/negative/zero/partial/over-request removals, the
  blacklist block, the ledger balance check and the invariant hub.
- Ran a real `play` session: fractional livestock sale rejected, then cash and herd
  status re-read.

## Commands used

```
bun /tmp/opencode/probes/p19.ts
bun src/farmbench/cli.ts play --seed 1 --max-tool-names 1 --commands '[
  "call {\"name\":\"get_finance\",\"args\":{}}",
  "call {\"name\":\"manage_livestock\",\"args\":{\"action\":\"sell\",\"herdId\":\"H-001\",\"head\":1.5}}",
  "call {\"name\":\"get_finance\",\"args\":{}}",
  "call {\"name\":\"get_herd_status\",\"args\":{\"herd_id\":\"H-001\"}}",
  "quit"]'
```

## What was not verified

- No full scored year (compute restriction), so no end-to-end settlement delta.
- Processing, auction and mortality removals were read from source
  (`registry-livestock.ts`, `registry-livestock-sales.ts`) but not executed with real
  individuals; the opening herd has no materialized individual table.
- No live model provider was invoked.
