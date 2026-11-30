# Findings and fixes — Processor counterparty (renewed analysis, 2026-11-30 current-source trace)

Scope: only Processor counterparty. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 1 prior finding(s) resolved since the prior audit; 3 finding(s) remain open.

## Open findings

### P-03 — Medium — Medium — (Medium) — Processor outlet ignores the term multiplier

`reputationPriceMultiplier` is applied at `tools/registry/markets.ts:1376-1378`. `reputationTermsMultiplier` is consumed generically (`buyer-standing.ts:115`, `elevator.ts:1193`, `consultation.ts:524`, `logistics.ts:1929`), so the stale "published but unused" claim is resolved globally. `send_to_processing` still uses only `getBuyerStanding(...).priceMultiplier` (`markets.ts:1300-1303`, `:1377`) and never exposes or applies a term to the processor receivable.

- **Fix:** `src/farmbench/tools/registry/markets.ts#marketsToolEntries` near `:1377` — read `processorStanding.termsMultiplier` and apply it to a documented processor term (pickup/settlement lag or a published fee), exposing it in `data`.
- **Positive regression:** a low processor score changes a term as well as price.
- **Negative regression:** a score drop changes price but no term; the test must fail after the fix.

### P-01 — Low — Low — (Low) — Processor is a global key, not a per-processor catalog id

`COUNTERPARTY.processor = 'processor'` (`reputation.ts:28`) is a single global record pre-seeded by `createReputationState`. `catalog/data/community/neighbours.json` and `landlords.json` contain no processor NPC, so two distinct processors cannot hold independent standing.

- **Fix:** add a `processors.json` catalog domain and resolve `COUNTERPARTY.processor` to `processor:<id>` at the sale/observation boundary while preserving the global key as a fallback.
- **Positive regression:** two processor ids keep independent scores after one sale each.
- **Negative regression:** a sale to id B changes id A's score; the test must fail after the fix.

### P-05 — Low — Low — (Low) — Observation does not disclose the exact applied processor multiplier

Observation carries a generic counterparty slice (`observe-views.ts:754-763`) with `priceMultiplier: reputationPriceMultiplier(record.score)`, and reputation-adjusted saleable-lot quotes, so standing is no longer fully hidden. But `send_to_processing` applies `getBuyerStanding(...).priceMultiplier` which also includes `regulatorComplianceFactor` (`buyer-standing.ts:100-113`) plus a welfare/transport overlay (`markets.ts:1351-1378`); the observation slice omits the compliance factor and overlay, so displayed and realized per-head payouts can diverge.

- **Fix:** `src/farmbench/engine/observe-views.ts` counterparty builder near `:761` — expose the same `getBuyerStanding(state, COUNTERPARTY.processor).priceMultiplier` and welfare/transport factors used by `send_to_processing`.
- **Positive regression:** displayed and realized per-head quotes match at a mid-band score.
- **Negative regression:** a mid-band score shows a stale quote; the test must fail after the fix.

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| P-02/P-04 (already resolved) | previously reported | `recordProcessorStanding` is the single-writer clawback authority (`reputation.ts`); `reputationTermsMultiplier` has live callers at `buyer-standing.ts:115`, `consultation.ts:533`, `credit.ts:728`, `elevator.ts:1255`; `send_to_processing` books a dated receivable; `VALUE_ADDED_PENDING_EXPIRY_DAYS` (`observe-alerts.ts`) exposes pending spoilage | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| P-01 | Low | OPEN — Low — (Low) — Processor is a global key, not a per-processor catalog id |
| P-03 | Medium | OPEN — Medium — (Medium) — Processor outlet ignores the term multiplier |
| P-05 | Low | OPEN — Low — (Low) — Observation does not disclose the exact applied processor multiplier |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.

