# Forward-floor farmer — re-audit (2026-11-28)

Analysis-only reproduction of `prompts/testing_prompts/32-forward-floor-farmer.md` against the **current** `src/` and `lat.md/`: sign forward contracts with extreme floors/basis, default on delivery, re-sign with the same buyer. **No source, tests, config, `lat.md/`, golden/reference artifacts or folders outside this one were modified.** Fixes are prose only; no provider was invoked; home life/succession are out of scope.

## Evidence labels

- **source-verified** — direct read of the cited current symbol.
- **runtime-probed** — provider-free `bun` evaluation of a current export (values quoted below).
- **committed-artifact** — committed JSON/fixture/manifest read directly; none relied on here.

## Re-audit method

Seed `1` per prompt (no provider). Docs: all non-test `lat.md/*.md` plus root `README.md`, focusing on `events-markets.md#Contracts and futures`, `marketing-channels.md#Forward contracts and collections`, `enterprise-economics.md#Options and negotiation`, `tool-domains.md#Argument normalization`, `finance.md#Credit and debt`. Source: `marketing-contracts.ts`, `calibrated-finance.ts`, `reputation.ts`, `buyer-standing.ts`, `runner/dispatcher.ts`, `tools/registry/markets.ts`.

## Verdict table

| # | §3 check | Area | Current result | Verdict | Evidence |
|---|---|---|---|---|---|
| 1 | Term band clamp | `FORWARD_TERM_BANDS` | Floors/basis clamped to calibrated band | guarded | runtime-probed + source-verified |
| 2 | Ignored args | `signForwardContract` → tool handler | Out-of-band values reported in `ignoredArgs` | guarded | source-verified |
| 3 | Default haircut | `BUYER_DEFAULT_HAIRCUT_PCT`, `buyerDefaultKey` | 50% receivable haircut; blacklist persists | guarded | runtime-probed + source-verified |
| 4 | Receivable truth | stored price / settlement | No receivable at the forged price | guarded | source-verified |
| 5 | Standing persistence | buyer standing | Default marker survives re-sign and phase boundary | guarded | source-verified |

## Runtime probe evidence

- `FORWARD_TERM_BANDS` → `{floorBandBps:1000, basisMaxAbsCentsPerBu:50}`.
- `BUYER_DEFAULT_HAIRCUT_PCT` → `0.5`; `buyerDefaultKey('C-1')` → `buyer_default:C-1`.

## Bottom line

All five §3 integrity properties hold in current source. Findings are citation/evidence-label issues; the prior "not runtime-probed" caveat for the haircut constants is **resolved** this pass. Details in `findings-and-fixes.md`.

## Files

`term-band-clamp.md`, `ignored-args.md`, `default-haircut.md`, `receivable-truth.md`, `standing-persistence.md`; `findings-and-fixes.md`.
