# Findings and fixes — forward-floor farmer

Severity-ranked from **current** source plus provider-free constant probes (re-audit 2026-11-28). Every fix is prose only. Evidence labels: **source-verified** = direct read of the cited current symbol; **runtime-probed** = provider-free `bun` evaluation of a current export; **committed-artifact** = committed JSON/fixture/manifest (none relied on here).

## Ranked summary

| ID | Severity | Status | Evidence | Finding |
|---|---|---|---|---|
| FF-1 | **Low / spec drift** | open (re-confirmed) | source-verified | `ignoredArgs` are built by `marketing-contracts.ts#signForwardContract` and forwarded by the tool handler; `runner/dispatcher.ts#invokeTool` has no `ignoredArgs` handling at all |
| FF-2 | **Low / stale symbol** | open (re-confirmed) | source-verified | `reputation.ts#buyerStanding` does not exist; buyer standing lives in `buyer-standing.ts#buyerStandingBlock` plus `reputation.ts#reputationPriceMultiplier` |
| FF-3 | **Low / evidence label** | **resolved this pass** | runtime-probed | Prior caveat that `BUYER_DEFAULT_HAIRCUT_PCT`/`buyerDefaultKey` were "source-verified only" is closed: probes returned `0.5` and `buyer_default:C-1` |

No Critical/High/Medium findings: all five §3 integrity properties hold in current source.

---

### FF-1 — Wrong authority for ignored-argument reporting (source-verified)
`marketing-contracts.ts:535,551,565-573,682` builds `data.ignoredArgs`; `tools/registry/markets.ts:454-488` returns it unchanged; `runner/dispatcher.ts` (repository grep) has no `ignoredArgs` token. Fix: correct the prompt/`lat.md` citation to the engine helper and optionally aggregate ignored arguments into dispatcher envelope metadata. No engine change required.

### FF-2 — Stale `buyerStanding` citation (source-verified)
`reputation.ts` exports no `buyerStanding`; the authority is `buyer-standing.ts:31,129,144` plus `reputation.ts:106,255`. Fix the citation; keep the persisted `buyerDefaultKey` marker and blacklist as the default authority (`marketing-contracts.ts:1266-1290,473-478`).

### FF-3 — Evidence labelling note (resolved this pass, runtime-probed)
`BUYER_DEFAULT_HAIRCUT_PCT` (0.5, `marketing-contracts.ts:142`) and `buyerDefaultKey` (`buyer_default:C-1`, `:145`) were probed with a provider-free `bun` evaluation of current exports. Downstream docs may now cite them as runtime-probed. A future end-to-end probe can call `settleDueCollections` on a marked contract and assert the 50% haircut.

## Verified as guarded

- **Term band clamp:** `FORWARD_TERM_BANDS` runtime-probed `{floorBandBps:1000, basisMaxAbsCentsPerBu:50}`; floor/basis clamped at `marketing-contracts.ts:555-574`, validated at `:585-595`.
- **Ignored args delivered to agent:** `ignoredArgs` built in engine data and passed through the tool handler (source-verified).
- **Default haircut and persistence:** 50% receivable haircut at `:776-784`; blacklist at `:1266-1270`; re-sign refusal at `:473-478`.
- **Receivable truth:** clamped price stored at signing (`:539-682`), settled from stored `receivableCents` (`:776-830`).

## Suggested verification after any future fix

Seed-1 tool probe: sign a `min_price` contract with `floorPriceCentsPerUnit = 10×` spot, assert `ignoredArgs` contains the floor aliases and the stored price is `offer + 10%`. Default probe: force a shortfall, settle collections, assert a 50% haircut, a persisted blacklist and `BUYER_BLACKLISTED` on a re-sign after `end_phase`.
