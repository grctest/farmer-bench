# Verification record — futures position

## Scope actually performed

- Read in full: all non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), root `README.md`, `CHANGELOG.md`. Design-map docs treated as current implementation map; `plans/` and `deferred/` were **not** consulted for status.
- Focus docs: `finance.md`, `finance-night.md`, `information-programs.md`, `events-markets.md`, `enterprise-economics.md`, `marketing-channels.md`, `scoring.md`, `invariants.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`.
- Source files read or grep-cited: `engine/markets.ts`, `engine/market-system.ts`, `engine/market-sale-paths.ts`, `engine/lender.ts`, `engine/reputation.ts`, `engine/insurance-engine.ts`, `engine/options.ts`, `engine/negotiation.ts`, `engine/tick.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/observe.ts`, `engine/observe-views.ts`, `tools/registry/markets.ts`, `tools/registry/quotes.ts`, `tools/registry/finance.ts`, `tools/registry/finance-credit.ts`, `tools/registry/schema-extras.ts`, `tools/input-schema-fallbacks.ts`, `tools/tool-codes.ts`, `tools/registry.ts`, `runner/dispatcher.ts`.

## Not performed

- No `bun test`, no full check chain (`bun run check`), no live model provider, no dispatcher probe, no `lat` CLI semantic search (unavailable without a key); all navigation used direct reads/grep.
- Runtime behavior is **not re-probed**. No claim in these documents is **runtime-probed**. Committed artifacts are dated evidence only.

## Evidence ledger

| Class | Count / use |
|---|---|
| S (source-verified) | All wiring, arithmetic and defect claims in stages 01–09 and findings FUT-01/02/03 |
| CA (committed-artifact) | Architecture context (ledger/Night ordering, tick order, tool registry contract, reputation advisory-only NAV rule) |
| R (runtime-probed) | 0 — explicitly none |
| H (historical) | 0 used for status; prior audit packs not consulted |

## Symbol status checks

| Prompt-cited symbol | Status in current source |
|---|---|
| `FUTURES_INITIAL_MARGIN_RATE` | Present, `markets.ts:88` = 0.08 (S) |
| `_MAINTENANCE_MARGIN_RATE`, `_CARRY_BPS_PER_DAY`, `_CONVERGENCE_DAYS` | Present aliases, `markets.ts:109-111` (S) |
| `futuresSettlementEntries` | Present, `market-system.ts:918`, live at `999,1502` (S) |
| `futuresMaintenanceFloorCents` | Present, `market-system.ts:968`, live at `996` (S) |
| `ForwardMarketingContract` | Present, `markets.ts:156` — forward, not futures (S) |
| `COUNTERPARTY`, `reputationPriceMultiplier`, `reputationTermsMultiplier`, `reputationServiceFeeMultiplier`, `recordDefaultReputation` | Present, `reputation.ts:18,106,112,124,255` (S) |
| `assertStateInvariants`, `postLedgerEntry`, `computeNav`, `runTick` | Present and live (S) |

## Conclusion

Technical support: **Partially functional**. Economic viability: **Not verifiable (source-only)**. FUT-01 and FUT-02 are source-proven disclosure/wiring defects; all other requested mechanics resolve to live symbols with exact call sites. No runtime success is claimed.
