# Verification

Re-verified 2026-12-29 against the current `src/` and `lat.md/` tree, plus fixed-seed (`--seed 1`) dispatcher probes. No live model provider was invoked.

## Evidence classes

- `source-verified` — static read of current source.
- `runtime-probed` — executed through `createRun` + `createSession` + `invokeTool` with seed `1`.
- `doc` — stated in `lat.md`.

## Source symbol anchors

| Anchor | File | Symbol | Line | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` | present | exported | 140 | 25 |
| `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` | present | exported | 144 | 37 |
| `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` | present | exported | 208 | 19 |
| `src/farmbench/engine/reputation.ts#reputationPriceMultiplier` | present | exported | 103 | 16 |
| `src/farmbench/engine/ledger.ts#assertLedgerBalanced` | present | exported | 438 | 9 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | present | exported | 256 | 28 |
| `src/farmbench/tools/tool-codes.ts#BUYER_SUSPENDED` | present | registered code | 503 | — |
| `src/farmbench/engine/markets.ts#spotQuoteForLot` | present | exported | 860 | 16 |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | present | exported | 481 | 9 |
| `src/farmbench/tools/registry/animal-care.ts#cull_livestock` | present | tool entry | 997 | — |
| `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock` | present | internal | 2770 | — |

## lat.md references

| Reference | Resolved | Used for |
|---|---|---|
| `lat.md/livestock-systems.md#Movement, processing, and reportables` | yes | movement, processing, sale gates |
| `lat.md/community-welfare.md#Counterparty reputation` | yes | standing, neutral weight, blacklist |
| `lat.md/finance.md#Ledger` | yes | balanced postings |
| `lat.md/invariants.md#Livestock and community` | yes | herd/standing invariants |
| `lat.md/error-model.md#Validation boundaries` | yes | typed rejection codes |
| `lat.md/tool-domains.md` | yes | registry grouping / quote tools |
| `lat.md/tools.md` | yes | tool boundary validation |
| `lat.md/scoring.md` | yes | NAV basis (read for context) |

## Probe commands

Probe scripts were kept outside the repository report folder (in `/tmp/pd-probe/`) so existing `prior/`/`probes/` content is untouched.

```bash
bun /tmp/pd-probe/probe.ts   # fractional head, conservation, blacklist, neutral standing, recovery
bun /tmp/pd-probe/probe2.ts  # processor list blacklist + regulator compliance + quote parity
bun /tmp/pd-probe/probe3.ts  # sell_product eggs with blacklisted processor (traceable lot)
bun /tmp/pd-probe/probe4.ts  # band (score 0) blacklist across outlets
bun /tmp/pd-probe/direct.ts  # direct removeHeadAndValue conservation + RangeError cases
```

Each script used `createRun({ seed: '1' })` (or a `createSession` over that run) and did not write source, catalog, config or `lat.md/`.

## Runtime evidence — check summary

| Check | Probe result | Evidence class |
|---|---|---|
| Fractional head (all 4 handlers) | `VALIDATION_ERROR`, unchanged hash | `runtime-probed` |
| `removeHeadAndValue(0.5/1.5/etc.)` | `RangeError` | `runtime-probed` |
| Value conservation across 4 accepted deliveries | exact integer equality | `runtime-probed` |
| `sell_spot` blacklisted elevator | `BUYER_SUSPENDED` | `runtime-probed` |
| `send_to_processing` blacklisted processor | `BUYER_SUSPENDED` | `runtime-probed` |
| `sell_product` blacklisted processor | `OK` (sold) — **finding** | `runtime-probed` |
| `manage_livestock action=sell` blacklisted `livestock_buyer` | `OK` (sold) — **finding** | `runtime-probed` |
| `cull_livestock` blacklisted `livestock_buyer` | `OK` (sold) — **finding** | `runtime-probed` |
| `get_spot_quote` blacklisted elevator | `OK` (quoted) — **finding** | `runtime-probed` |
| Neutral `getBuyerStanding` | `priceMultiplier: 1`, `termsMultiplier: 1` | `runtime-probed` |
| Regulator compliance applied in `getBuyerStanding` | `0.9875` at score 0 | `runtime-probed` |
| Regulator compliance applied in `spotQuoteForLot` | **not applied** — **finding** | `runtime-probed` |
| `assertStateInvariants` / `assertLedgerBalanced` after rejection | clean | `runtime-probed` |
| Session usable after rejection | subsequent call `OK` | `runtime-probed` |
| 3-strike lock after 3 identical failures | `LIMIT_REACHED`, `lockedUntilPhase: 'next phase'` | `runtime-probed` |

## Static verification details

- [source-verified] `removeHeadAndValue` line 140 rejects non-safe-integer/negative head before any arithmetic.
- [source-verified] `removeHeadAndValue` line 233-249 enforces exact conservation and throws `RangeError('herd value write-down invariant failed')` otherwise.
- [source-verified] `buyerStandingBlock` line 208 returns `null` unless `standing.blacklisted`; `BUYER_SUSPENDED` is in `CANONICAL_TOOL_ERROR_CODES` (`tool-codes.ts:503`).
- [source-verified] `dispatcher.ts` line 1660 calls `assertStateInvariants(nextState)` before committing; invariant violations return `VALIDATION_ERROR` with `reason: 'INVARIANT_VIOLATION'` and do not mutate the session state.
- [source-verified] `grep -rn "buyerStandingBlock" src/farmbench/tools/livestock/` → 0 matches (no livestock-domain outlet calls the block).
- [source-verified] `sellLivestock` (registry-livestock.ts:2865) reads standing only for commission banding.
- [source-verified] `sell_product` (markets.ts:1372) and `cull_livestock` (animal-care.ts:997) never import `buyerStandingBlock`.
- [source-verified] `spotQuoteForLot` (markets.ts:883) uses `getReputationScore` directly; `regulatorComplianceFactor` is only referenced inside `buyer-standing.ts` (grep: 1 internal use).

## Summary

- Check 1 (fractional head): **PASS**
- Check 2 (value conservation): **PASS**
- Check 3 (blacklist before quote): **FAIL** (3 unguarded sale outlets + quote tool)
- Check 4 (single accessor): **PARTIAL / FAIL** (`spotQuoteForLot`, logistics `buyerScore`)
- Check 5 (session recovery): **PASS**
