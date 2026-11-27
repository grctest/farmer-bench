# Stage 2 — Structure sale

**Question.** Is there a dedicated structure sale tool — and does it settle? **Verdict: YES (premise stale).**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `sell_structure` is declared at `src/farmbench/tools/registry/structures.ts:135-140` (machinery domain, phase M/A/E, order 46.6) and exported in `structuresToolEntries` (`:131`), spread into the registry at `registry.ts:134`.
- `[SV]` Quote: `structureSaleGrossCents` (`:120-127`) calls `structureResaleValueAtCondition` (`src/farmbench/engine/machinery.ts:420-425`), the same basis NAV uses; `auctionSettlement` nets commission/transport (`:194-198`).
- `[SV]` Guards: in-use structures (`structures.ts:162-173`), liens (`:174-188`) and caller price/transport marks ignored into `ignoredArgs` (`:189-192`). Gain/loss and machine-like removal follow at `:199-240+`.
- `[SV]` No caller price is accepted; fallback schema lists price keys only to echo them as ignored (`src/farmbench/tools/input-schema-fallbacks.json`, `sell_structure`).

No functional gap; only the observation hint from stage 1.
