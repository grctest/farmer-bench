# Findings and fixes — co-op & price-hedging farmer (v4)

Severity-ranked, with exact file/symbol-level fixes. Every v3 `still-open`/`NEW` finding was re-opened against current source; no runtime probe result is claimed in v4 ("source-verified, runtime not re-probed" throughout). v3 IDs are retained. **Status is v4 status.**

Severity: **Critical** = crash/mint/headline action unusable; **High** = materially misleads a marketing agent; **Medium** = survivable value-destroying/dead seam; **Low** = inconsistent detail; **Design** = needs external data. Status: **FIXED** = verified closed by applied post-v3 work; **still-open** = re-confirmed present; **NEW**/**REGRESSED** = first raised or re-broken in v4 (none here; CH-18 is a carried v3 NEW).

---

## CH-18 — Low — still-open — Force-majeure relief books a fictional delivery

**Current evidence.** A granted claim writes `status: 'settled'`, `deliveredQuantity = contract.quantity`, `grossDeliveredQuantity = contract.quantity`, `settlementCents: 0` (`src/farmbench/tools/registry/advanced-systems.ts:1238-1254`). The invariant requires `status === 'settled' ⇒ deliveredQuantity === quantity` (`src/farmbench/engine/state/invariants.ts`), so the write is state-valid and ticks cleanly, but no `relieved` status distinguishes excused non-delivery from performance and no ledger/reputation entry records the relief. Source-verified, runtime not re-probed.

**Exact fix.** Add a `relieved` status accepted by `assertStateInvariants` and write it from `claim_force_majeure`; alternatively post a zero-value relief ledger entry and a `FORCE_MAJEURE_RELIEF` reputation note.

## CH-16 — High (design) — still-open (partial) — Small-profit season still not demonstrated on seed 1

**Current evidence.** `docs/reference/scripted-year-baseline.json:16-44` is 2/3 profitable — seed 1 `profitable: false` (−478,835¢), seeds 2–3 `profitable: true` (+945,707/+1,469,650¢). `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` (`scripts/check-reference-year.ts:13`) only sets the published-flag threshold; `:40-55` fails closed when a published flag disagrees with recomputed profit in either direction, so an honestly flagged unprofitable seed 1 is allowed. `lat.md/validity-evidence.md` records seed 1 unprofitable and seeds 2–3 profitable with bidirectional checks. Source/artifact-verified, runtime not re-probed.

**Caveat.** Downgraded from FIXED: seed 1 remains unprofitable, the benchmark is only 2/3 profitable, and there is no co-op/hedging band; joining a co-op is still immediately NAV-negative by the 15% illiquidity haircut while patronage is modest. **Fix:** calibrate fixed costs/yields and publish a co-op-specific reference band (external-data/product decision).

## CH-10 — Medium — FIXED — Shared market no longer structurally empty

**Current evidence.** A competitor catalog is now shipped (`src/farmbench/catalog/data/competitors/competitors.json`) and loaded into the standard bundle (`src/farmbench/catalog/loader.ts:316,362`). `get_shared_market` is a registered read (`src/farmbench/tools/registry/foundation.ts:135-137,774-776`) returning `sharedMarketReport(state)`, and the dispatcher seeds the competitor arena whenever `catalog.competitors` is defined (`src/farmbench/runner/dispatcher.ts:401-404`). Source-verified, runtime not re-probed.

**Fix.** None required. **Caveat:** the actual `sharedMarketReport` payload on seed 1 was not re-probed; the structural reason for empty nulls (no competitor catalog) is removed.

## CH-17 — Low — FIXED — Coop/hedge levers in opportunity ranking

**Current evidence.** `PROFIT_OPPORTUNITIES` contains `coop_capital`, `contract_sale`, `hedge_futures`, `negotiation` (`src/farmbench/engine/profit-opportunities.ts:260-280`), and `opportunityRelevance` now gives them a non-zero baseline: `return coopActive ? 25 : 5` (`:623`). The v3 "relevance 0 on a fresh farm" condition is gone. Source-verified, runtime not re-probed.

**Fix.** None required. **Caveat:** whether relevance 5 cracks the four-slot observation slice on day 1 was not re-probed; `get_profit_levers` remains the authoritative full catalog.

## Verified FIXED (re-confirmed)

- **CH-12 (Critical):** `open_negotiation` binds fair price to the engine market mark and clamps caller values (`src/farmbench/tools/registry/advanced-systems.ts:287-317`); `settle_negotiated_sale` enforces the `[0.5x,2x]` band (`src/farmbench/engine/negotiation.ts:52-69`).
- **CH-13 (Critical):** HTA/basis/min-price stored as `type:'forward'` + `pricingVariant` (`src/farmbench/engine/marketing-contracts.ts:368-412`).
- **CH-14 (Critical):** force-majeure evidence state-derived, caller booleans ignored (`advanced-systems.ts:1163-1180`); grant write is state-valid (CH-18 caveat).
- **CH-4/CH-5 (Critical):** `futuresSettlementEntries` balanced posting shared by voluntary close and Night liquidation (`src/farmbench/engine/market-system.ts`, `markets.ts:49`).
- **CH-1 (High):** direct/Night capital calls credit `equityCents` (`src/farmbench/tools/registry/finance.ts`, `src/farmbench/engine/coop-system.ts:93`); NAV reads `coopEquityValueCents` (`scoring.ts:84`).
- **CH-6 (High):** `settle_negotiated_sale` consumes the lot and posts cash (`advanced-systems.ts:452,529-566`).
- **CH-7 (High):** reputation price/terms multipliers live in forward and spot paths (`src/farmbench/engine/reputation.ts`, `src/farmbench/tools/registry/markets.ts:203`).
- **CH-2/CH-3/CH-9/CH-8:** failure write-down, scheduled calls, roll/cancel/limit-order honesty, market-rhythm auto-seed (`src/farmbench/runner/dispatcher.ts:370`).
- **CH-6b/CH-7b/CH-15/CH-11:** persisted fair price/seed, `optionMarginCallCents` wired (`src/farmbench/engine/financial-lifecycle.ts:157`), no duplicate registration in `advancedSystemsToolEntries`.

---

## v3 findings: now closed / downgraded

- **CH-16 is NOT closed** — downgraded to still-open (partial): seed 1 unprofitable (2/3 profitable), published flags verified bidirectionally rather than an all-seeds floor, and no co-op band.
- **CH-10** — competitor catalog shipped/loaded; shared market structurally populated.
- **CH-17** — baseline non-zero relevance for coop/hedge levers.
- No other v3 `still-open`/`NEW` co-op finding was closed; CH-18 remains open.

## Recommended fix order

1. CH-18 — add a `relieved` status/relief ledger so excused non-delivery is not counted as performance.
2. CH-16 residual — co-op-specific reference band (data/product decision).
3. Preserve all FIXED money guards (negotiation band, contract variants, balanced futures) with their regression tests; do not reintroduce caller-trusted pricing.
