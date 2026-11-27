# Stage 2 — Cull selection

**Question.** Can the agent identify a cullable animal and read back price inputs? **Verdict: WORKS.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `cullClassForHerd` (`src/farmbench/engine/livestock-cohorts.ts:1383-1420+`) derives class from persisted state: poultry age/condition/health (`:1387-1398`), feedlot weight/days-on-feed (`:1400-1420`), other species health/condition/daysOpen. No caller label.
- `[SV]` `cullQuoteForHerd` (`registry-livestock.ts:2028-2066`) re-reads that assessment (`:2047`) and returns class, lateness, reason and curve price; observation mirrors class/lateness (`observe-views.ts:859-870`).
- `[SV]` Settlement permits a caller to assert only a *worse* class/later date (`:2189-2210`); upgrades are rejected via `rejectedCullArgs`.

No functional defect; only the quote-discoverability gap of stage 1. **Fix (optional):** echo `cullQuoteForHerd(...).priceCentsPerHead` in `slices.culls`.
