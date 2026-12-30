# 05 — `manage_markets` dispatcher route

## Question

Do the `manage_markets action=bid` and `action=weight` dispatcher routes exist
and return real state, not just notices?

## Source trace

`src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`
defines a single tool `manage_markets` (`order: 114.0`, `domain: 'markets'`,
`phase: 'M/A/E'`) with four actions:

- `enable` — calls `enableMarketRhythm(state)` and mutates `extendedSystems.marketRhythm`.
- `calendar` — returns `marketRhythmStatus(state)` (readout), `MARKET_REPORTS`
  and `marketRhythmAlerts(state)`.
- `bid` — returns a state-derived bid from `cashBidCents`; unbound crop form or
  lot-bound `spotQuoteForLot` form.
- `weight` — returns `weightClassAdvice` with species/herd weight, plus a
  recommendation/outlet block when advice is `sell`.

Wiring: `src/farmbench/tools/registry.ts:141` spreads `marketRhythmToolEntries`
into `TOOL_REGISTRY`. `availableToolsForState` exposes it at seed 1 morning.
No state mutation occurs on `bid`/`weight` (they are read actions by design).
`enable` and `calendar` mutate/read the persisted seam.

## Fixed-seed probes (`--seed 1`, day 1 morning)

| Call | Result |
|---|---|
| `action=bid crop=corn` | `OK`, `{bidCents:468, spotQuoteCentsPerUnit:460, spreadCentsPerUnit:8, bidBasis:'market-close'}` |
| `action=bid lot_id=L-PROBE-CORN-1` | `OK`, lot quote 460, bid 466, `bidBasis:'lot-quote'`, `enablingTool:'sell_spot'` |
| `action=bid lot_id=... crop=soybean` (mismatch) | `VALIDATION_ERROR` |
| `action=bid` (no crop/lot) | `VALIDATION_ERROR` (`field:'crop'`) |
| `action=weight species=cattle weight_kg=700` | `OK`, `cls:'target'`, `advice:'sell'`, `targetKg:650` |
| `action=weight species=sheep weight_kg=50` | `VALIDATION_ERROR` |
| `action=weight species=cattle` (no weight) | `VALIDATION_ERROR`, `enablingTool:'get_herd_status'` |
| `action=weight herdId=H-001` (default layer flock) | `VALIDATION_ERROR` (cattle/hog only) |
| `action=weight herdId=H-BEEF-1` (injected feedlot 700 kg) | `OK`, recommendation + 3 outlets |
| `action=enable` | `OK`, `{enabled:true}` |
| `action=calendar` | `OK`, reports calendar; already `enabled:true` at session creation |

## Provider schema surface

`manage_markets` is **absent** from
`src/farmbench/tools/input-schema-fallbacks.json` and from
`TOOL_ARG_KEYS_BY_NAME`. As a result `fallbackArgKeysFor('manage_markets')`
returns only the shared common union and the generated provider schema is a
broad global migration union (dozens of unrelated keys; `species` typed
`{"not":{"type":"null"}}`, no canonical `weightKg`/`lotId`/`herdId` spelling).
It still dispatches because the handler reads aliases (`lotId`, `herdId`,
`weightKg`, `weight_kg`) and the dispatcher normalises arg keys. The runtime
route works; the schema is noisy and non-authoritative.

## Assessment

**Works.** Both routes exist, are reachable through the dispatcher, return
state-derived values and are covered by `market-rhythm.test.ts` (14/14 pass).
They do not mutate state for `bid`/`weight`, which matches the "advisory
signal" contract, but that is the advisory-only seam recorded in
[findings-and-fixes.md](findings-and-fixes.md).

Evidence classes: `source-verified`, `runtime-probed`, `test-verified`.

## Fix

- Add `manage_markets` to `TOOL_ARG_KEYS_BY_NAME` /
  `input-schema-fallbacks.json` with handler arguments:
  `action, crop, lotId/lot_id, species, herdId/herd_id, weightKg/weight_kg`.
- Give `manage_markets` an explicit `inputSchema` with an action enum
  `['enable','calendar','bid','weight']` so the model sees the four routes
  rather than a global union.
- Add a test asserting the provider schema exposes all four actions and the
  lot/herd arguments.
