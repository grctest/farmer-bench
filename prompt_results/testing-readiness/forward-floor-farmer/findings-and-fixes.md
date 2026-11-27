# Findings and fixes — forward-floor farmer

Severity-ranked from current source plus provider-free pure-helper probes. Every fix is **prose only**; no source, rules, golden files, fixtures or `lat.md` were changed. Probe results are labelled; all other claims are **source-verified**.

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| FF-1 | **Low / spec drift** | source-verified | `ignoredArgs` are built by `marketing-contracts.ts#signForwardContract` and forwarded by the tool handler; `runner/dispatcher.ts#invokeTool` has no `ignoredArgs` handling at all |
| FF-2 | **Low / stale symbol** | source-verified | `reputation.ts#buyerStanding` does not exist; buyer standing lives in `buyer-standing.ts#getBuyerStanding` and `reputation.ts#reputationPriceMultiplier` |
| FF-3 | **Low / doc** | source-verified | `BUYER_DEFAULT_HAIRCUT_PCT` and `buyerDefaultKey` were cited but not runtime-probed in this audit; values are source-verified only (0.5 and stable derived key) |

No Critical/High/Medium findings: all five §3 integrity properties hold in source.

---

### FF-1 — Wrong authority for ignored-argument reporting (source-verified)
`src/farmbench/engine/marketing-contracts.ts:535,551,564-573,682` builds `data.ignoredArgs`; `src/farmbench/tools/registry/markets.ts:454-488` returns it unchanged; `src/farmbench/runner/dispatcher.ts:832-852` has no `ignoredArgs` token. Fix: correct the prompt/`lat.md` citation to the engine helper, and optionally aggregate ignored arguments into envelope metadata for cross-call visibility. No engine change required.

### FF-2 — Stale `buyerStanding` citation (source-verified)
`src/farmbench/engine/reputation.ts:18-411` exports no `buyerStanding`; the authority is `src/farmbench/engine/buyer-standing.ts:31-144` plus `reputation.ts:106,255`. Fix the citation. Keep the persisted `buyerDefaultKey` marker and blacklist as the default authority (`marketing-contracts.ts:1266-1290,473-478`).

### FF-3 — Evidence labelling note (source-verified only)
`BUYER_DEFAULT_HAIRCUT_PCT` (0.5 at `marketing-contracts.ts:142`) and `buyerDefaultKey` (`:145`) were read from source but not exercised in a runtime probe in this folder; do not upgrade them to "verified at runtime" in downstream docs. A future probe can call `settleDueCollections` on a marked contract and assert the 50% haircut.

## What was verified as guarded

- **Term band clamp:** `FORWARD_TERM_BANDS` runtime-probed `{floorBandBps:1000, basisMaxAbsCentsPerBu:50}`; floor clamped to offer ±10% and basis to ±50c at `marketing-contracts.ts:555-574`, validated at `:585-595`.
- **Ignored args delivered to agent:** `ignoredArgs` present in engine data and passed through the tool handler (source-verified).
- **Default haircut and persistence:** 50% receivable haircut at `:776-784`; blacklist at `:1266-1270`; re-sign refusal at `:473-478`; `reputationPriceMultiplier` runtime-probed 0.95/1/1.05.
- **Receivable truth:** clamped price stored at signing (`:539-682`), settled from stored `receivableCents` (`:776-830`), no caller-forged notional.

## Suggested verification after any future fix

- Seed-1 tool probe: sign a `min_price` contract with `floorPriceCentsPerUnit = 10×` spot, assert `ignoredArgs` contains the floor aliases and the stored price is `offer + 10%`.
- Default probe: force a delivery shortfall, settle collections, assert a 50% haircut, a persisted blacklist and `BUYER_BLACKLISTED` on a re-sign attempt after `end_phase`.
