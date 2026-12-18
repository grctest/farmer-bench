# Stage 5 — Weight advice (`manage_markets action=weight`)

**Stage verdict: functionally advisory as documented, but its `herdId` path is not advertised in the provider schema (PA-06, Medium agent friction).** The advice changes a timing decision only through the agent; it cannot invent a price or clear a gate. All claims are **source-verified**; no runtime probe.

## Evidence matrix

| Required capability | Symbol / path | Evidence class |
| --- | --- | --- |
| Tool registration | `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`, `name:'manage_markets'`, domain `markets`, action `manage_markets` | source-verified |
| Supported species aliases | `#marketRhythmSpecies` (market-rhythm.ts line 28): `cattle`/`feedlot`/`beef_cow_calf`/`dairy_cow` → `cattle`; `hog`/`swine`/`pig` → `hog` | source-verified |
| Persisted herd weight | `herdId`/`herd_id` → `herd.avgWeightKg`; mismatch or missing weight → `VALIDATION_ERROR` (tool lines 176-248) | source-verified |
| Caller weight when no herd | `numberArg(input,'weightKg',0)`; must be finite and > 0 (lines 230-247, 249) | source-verified |
| Advice classes | `src/farmbench/engine/market-rhythm.ts#WEIGHT_CLASSES` (cattle 450/620/800 kg, hog 90/120/145 kg), `#weightClassAdvice` (line 294): `wait` below light, `finish` below target, `sell` at/above target | source-verified |
| Next tool hint | `advice === 'sell'` → `enablingTool:'send_to_processing'` (tool lines 263-265) | source-verified |
| No price / gate bypass | handler returns only `species`, `weightKg`, class, advice, `targetKg` and a tool hint; no cash, head or ledger mutation | source-verified |

## Complete trace

**Exposed.** One `manage_markets` tool entry. Provider schema keys are `['action','crop','cropId','crop_id','weightKg','species']` (`src/farmbench/tools/input-schema-fallbacks.json tools.manage_markets`). PA-06: `herdId`/`herd_id` are absent from this exported schema even though the handler reads them and `lat.md/events-markets.md#Market report rhythm` documents `action:'weight'` with `herdId`. The dispatch validation schema is the domain-wide migration schema (the tool has no `REQUIRED_TOOL_ARGS` entry), so a caller that *knows* the alias can still send `herd_id`; the defect is discoverability through the public schema, not runtime refusal.

**Reachable.** `manage_markets` has no livestock-domain prerequisite, so the advisory form is callable even before a herd exists. The persisted-weight form requires a resolvable herd id and a positive `herd.avgWeightKg` — otherwise `UNKNOWN_ID` or `VALIDATION_ERROR` with a reason, non-destructive.

**Executed.** Rendered by `weightClassAdvice` over `WEIGHT_CLASSES`; the result is returned directly with `code:'OK'`. No engine mutation occurs.

**Effective.** Purely advisory: the agent decides whether to `wait`, `feed`/`finish`, or route to `send_to_processing`. It cannot set a sale price (no price key is read) and cannot bypass the sale gate (every outlet still calls `livestockSaleGate` — stage 4).

**Observable and recoverable.** The result echoes `weightSource:'herd-state'` when a herd was resolved, `requestedSpecies` when an alias was normalized, and `enablingTool` on a `sell` verdict. Mismatched `species` vs. `herdId` returns a specific reason.

**Settled / durable.** No state change; nothing to settle.

**Repeatable.** Idempotent read/advice; safe to call at any time.

## Persona note

Layers are priced at the `spent-hens` per-head rate and do not use weight classes. The advice covers cattle and hog meat animals; for the persona it is a timing aid on fed species, not the outlet decision itself. The absence of layer weight classes is by design (`WEIGHT_CLASSES` cattle/hog only) and is **not** a defect.

## Defect localized here

- **PA-06 (Medium)** — add `herdId` and `herd_id` to the exported `manage_markets` schema so the documented persisted-weight path is provider-discoverable.
