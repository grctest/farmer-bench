# Stage 5 — Effect on persisted state

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Finding AF-04 (unbound scope).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `applyAutomationEffect` executes `auto_feeder` branch via `autoFeed` | `automation-effects.ts:66`, `:514` | source-verified |
| `AUTO_FEED_KG_PER_HEAD = 2` kg drawn from real inventory | `automation-effects.ts`, `automation-assets.ts` | source-verified |
| Effect mutates inventory/herd state, not just a message | `automation-effects.ts:66` | source-verified |
| `scopedHerds` with undefined linkedId returns all herds | `automation-effects.ts:54-63` (`:61`) | source-verified |

## Full trace

- **Public tool/schema:** no direct effect tool; effect occurs at Night from bound rule.
- **Registration/availability:** requires serviced, powered, bound asset.
- **Handler:** `autoFeed` (`:66`) resolves herds via `scopedHerds` (`:54`), draws 2 kg/head from feed inventory, credits herd reserve; emits note if no feed.
- **Engine mutation:** inventory −2 kg/head, herd reserve +2 kg/head.
- **Scheduler/Night:** nightly via `runNightAutomations`/`runTick`.
- **Persisted state/invariants:** inventory/reserve; `state/invariants.ts:104`.
- **Observation/alert:** effect note + next tool.
- **Ledger/NAV:** inventory value shift; no cash post.
- **Exact symbols:** `applyAutomationEffect` `automation-effects.ts:511`; `autoFeed` `:66`; `scopedHerds` `:54`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Real inventory draw (pass). Unbound feeder targets every herd (AF-04, Medium). No-feed no-op honest (pass at source; note emitted). No feed/cash mint (pass).
