# Findings and fixes - processor counterparty

Counts: **Critical 0, High 0, Medium 1, Low 0** (1 total).
Evidence: source-verified. No runtime probe was performed.

---

## PR-M1 - The catalog per-processor reputation key is never seeded or written

- **Severity:** Medium (dead catalog data; a documented key returns a fabricated neutral score)
- **Evidence:** source-verified
- **Exact locations:**
  - `src/farmbench/catalog/data/markets/markets.json:2-14` - processors publish
    `reputation_key: processor:prairie_processing` / `processor:county_lockup`.
  - `src/farmbench/engine/reputation.ts:354-367` - `processorReputationKey` and
    `resolveProcessorReputationKey` fall back to the base `processor` key when
    the per-id record is absent.
  - `src/farmbench/engine/reputation.ts:322-352` - `recordProcessorStanding`
    writes the per-id key only when a `processorId` is supplied, and every
    caller omits it (`recordWelfareReputation` `:438-455`; clawback
    `src/farmbench/tools/registry/programs.ts:1788`).
  - `src/farmbench/tools/registry/markets.ts:1399-1400,1963` - the delivery
    reports `processorStandingKey: processor:prairie_processing` although the
    read resolved to the base key.
- **Why it matters:** an agent that reads the catalog and calls
  `get_reputation('processor:prairie_processing')` receives the default record
  (score 50), not the welfare-updated `processor` standing. The reported
  `processorStandingKey` also names the record that was not read. And if any
  future caller does pass an id, `recordProcessorStanding` adjusts both keys,
  so the per-id and base records diverge after a base-only welfare write.
- **Exact fix:** seed every catalog processor key from the base record at state
  creation (or have `recordWelfareReputation` accept and thread the catalog
  processor id), and make `resolveProcessorReputationKey` the single writer
  authority so the per-id and base keys cannot diverge. Report the resolved key,
  not the requested one.
- **Positive regression:** a delivery with welfare above 50 raises both `processor`
  and `processor:prairie_processing`, and `get_reputation` with either id shows the
  same score.
- **Negative regression:** with no processor catalog entry, the base key still
  works and the reported key is `processor`.
