# Verification - bloom-spray pollination farmer

## Read

- Prompt file fully.
- Non-test design docs relevant to the five surfaces: `lat.md/enterprise-economics.md`,
  `lat.md/compliance-trade.md`, `lat.md/crops.md`, `lat.md/marketing-channels.md`,
  `lat.md/tool-catalog.md`, `lat.md/livestock.md`, `lat.md/architecture.md`,
  `lat.md/state-model.md`; root `README.md`. Deeper docs are the same shared graph used by
  the other prompts in this batch and were sampled by heading for the named concepts.
- Source: `apiary-gates.ts` (full), `apiary-booking-fee.ts` (full),
  `registry-apiary-contracts.ts` (full), `bees.ts` (pollination, rented hives, settlement,
  colony storage, contract reconciliation sections), `apiary-quality.ts` (storage,
  fallout, hive-grade sections), `market-sale-paths.ts` (settled lot pricing),
  `agronomy-field-weather.ts` (full), `agronomy.ts` (pollination call site),
  `crop-completion-harvest.ts` (pollination call site), `bees-winter-storage.ts`
  (settlement), `registry-apiary-harvest.ts` (harvest), `registry-livestock-sales.ts`
  (honey grade/sale), `invariants-livestock.ts` (contract invariant), `ledger.ts`
  (account balance direction), `grade-discounts.ts` (full).

## Runtime probes

- `bun /tmp/opencode/probe-29.ts` - pure helpers only, no test suite, no model provider:
  `advanceHoneyStorage`, `apiaryStorageQuality`, `pollinationFactor`, `beekeeperFallout`,
  `contractBloomSpray` on a fabricated work-orders-only state.

## Not probed

- No full multi-year scored run and no `bun test`/coverage/golden suite (forbidden by the
  brief). The end-to-end contract settlement was verified by source reading, not by driving
  a live apiary through the play CLI; the pure-function probes cover the arithmetic and the
  work-order evidence gate.
- Storage degradation over a real season: runtime not re-probed.

## Commands used

```
bun /tmp/opencode/probe-29.ts
```
