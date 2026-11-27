# Stage 5 — Manage-markets route

The `manage_markets action=bid` and `action=weight` routes must exist, be registered once and return real state rather than notices.

## What works

- `[src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries]` (`market-rhythm.ts` tool file `:20-103`) defines a single `manage_markets` tool with `enable`, `calendar`, `bid`, `weight` actions; it is registered once in `tools/registry.ts:63,118` and gated to `M/A/E`.
- `bid` returns a computed `bidCents`; `weight` validates species aliases and returns a real class assessment (`:55-96`). Fallback keys (`action`, `crop`, `species`, `weightKg` via `COMMON_TOOL_ARG_KEYS`, `input-schema-fallbacks.ts:346-468`) let native tool-callers express the arguments.

## What is broken or missing for an AI agent

- Both routes are **read-only**: they return `state` unchanged (`:57-61,84-95`), so nothing observable in the world changes and there is no settlement effect. That is correct for an advisory tool only if an executable companion exists — it does not (Stage 4).
- No dispatcher-level test exercises `action=bid`/`action=weight` end-to-end; coverage is a unit test plus `calendar` reachability (`tests/unit/engine/market-rhythm.test.ts:81-111`).

## How to fix

- Keep the advisory routes but add the executable `sell_signal` action and dispatcher tests asserting bid/weight results plus the (intentionally) unchanged cash/ledger on advisory calls; add a test that `sell_signal` changes them.

## Evidence

- `tools/registry/market-rhythm.ts:20-103`; `tools/registry.ts:63,118`; `input-schema-fallbacks.ts:346-468`; `tests/unit/engine/market-rhythm.test.ts:81-111`.
- `[[lat.md/tool-domains#Registry groups]]`; probe unrun (EIO).
