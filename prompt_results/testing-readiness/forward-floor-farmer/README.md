# Forward-floor farmer — analysis-only audit

## Scope

Analysis-only reproduction of `prompts/testing_prompts/32-forward-floor-farmer.md` from the contract-parameter forger persona: sign forwards with extreme floors/basis, default on delivery, and try to re-sign with the same buyer. **No source, tests, config, `lat.md/`, golden files or other audit folders were modified.** All fixes are prose only; no model provider was used. Home life/succession are out of scope.

## Seed and method

- Prompt seed `1`. Deterministic **pure-helper runtime probes** were run against current source via `node --experimental-strip-types` (no model provider, no dispatcher session); all other claims are **source-verified**. Full seed-1 dispatcher probes were not completed because of concurrent-edit I/O errors and a missing `node_modules/@noble/hashes/_md.js`.
- Docs: all non-test `lat.md/*.md` plus root `README.md`; focus on `lat.md/events-markets.md#Contracts and futures`, `lat.md/marketing-channels.md#Forward contracts and collections`, `lat.md/enterprise-economics.md#Options and negotiation`, `lat.md/tool-domains.md#Argument normalization`, `lat.md/finance.md#Credit and debt`.
- Source: `marketing-contracts.ts`, `calibrated-finance.ts`, `reputation.ts`, `buyer-standing.ts`, `runner/dispatcher.ts`, `tools/registry/markets.ts`.

## Verdict table

| # | Check | Area | Result | Verdict |
|---|---|---|---|---|
| 1 | Term band clamp | `FORWARD_TERM_BANDS` | Floor limited to ±1000 bps of offer; basis clamped to ±50c/bu | guarded (runtime-probed bands) |
| 2 | Ignored args | `ignoredArgs` in handler data | Out-of-band terms echoed in engine `data` via the tool handler; dispatcher has no separate aggregation | partially guarded (spec drift) |
| 3 | Default haircut | `BUYER_DEFAULT_HAIRCUT_PCT` | 50% receivable haircut, blacklist and standing hit | guarded |
| 4 | Receivable truth | `signForwardContract`, `settleDueCollections` | Price clamped before notional/receivable computed | guarded |
| 5 | Standing persistence | `buyerDefaultKey`, blacklist | Persisted in `programsState.applications`/`marketSalePaths`; re-sign → `BUYER_BLACKLISTED` | guarded (stale symbol in prompt) |

## Runtime probe evidence (provider-free, synthetic state)

- `FORWARD_TERM_BANDS` → `{floorBandBps:1000, basisMaxAbsCentsPerBu:50}`.
- `reputationPriceMultiplier(0|50|100)` → `[0.95, 1, 1.05]`.
- `BUYER_DEFAULT_HAIRCUT_PCT` (0.5) and `buyerDefaultKey('C-1')` were **not** runtime-probed; values are source-verified at `marketing-contracts.ts:142,145`.

## Files in this folder

- `term-band-clamp.md`, `ignored-args.md`, `default-haircut.md`, `receivable-truth.md`, `standing-persistence.md` — one document per §3 check.
- `findings-and-fixes.md` — severity-ranked findings and prose-only fixes.
