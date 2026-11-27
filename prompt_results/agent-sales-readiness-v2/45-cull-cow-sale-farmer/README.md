# Cull-cow-sale farmer — agentic readiness audit (v2)

This folder audits one narrow lens: an agent inspects herd status, selects a cull, checks the engine price curve and standstill gate, respects transport welfare, calls the cull-sale tool, and verifies settled cash. The persona does not chase crop marketing, grain grades or home life; cull-to-cash transmission is the whole edge.

## Scope and method

- Grounded in `README.md` and non-test docs, especially [[lat.md/livestock]], [[lat.md/livestock-systems#Welfare and husbandry]], [[lat.md/marketing-channels]], [[lat.md/community-welfare#Animal care]], [[lat.md/compliance-trade#Food safety]], [[lat.md/tool-catalog]], [[lat.md/tool-domains]], [[lat.md/agent-readiness]], [[lat.md/simulation]], [[lat.md/validity]] and [[lat.md/validity-evidence]].
- Traced every section-4 symbol and all callers across `src/` and `tests/`: `sellLivestock`, `defaultCullPriceCentsPerHead`, `cullPriceCurve`, `saleGateForHerd`, `transportWelfare`, plus the newer state-derived cull quote, schema fallbacks, observation slices and the committed cull mechanic scenario.
- One fixed-seed (`--seed 1`) CLI probe was attempted three times and blocked by injected `EIO reading .../src/farmbench/cli/commands/verify-run.ts`. No live model provider was invoked; findings rest on source-verified caller chains and the committed baseline, with probe unreproducibility recorded as Info.

## Verdict

**Partially ready.** The suspected dead/advisory seam is not dead: engine price curve, gates and transport are live in `sellLivestock`, and the v1 NAV double-count, caller-asserted cull class and hidden schema gaps are now fixed. The remaining core gap is that the two cull sale outlets price and gate the same animal differently — `sellLivestock` uses a state-derived class curve and reputation, while the season-evidenced `cull_livestock` uses a flat engine price with no reputation — and the observation quote is not sourced from either curve.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Herd/cull attributes are partly observable, but the advertised quote is a crude formula and points at the wrong tool. |
| 2. Cull selection | [stage-2-cull-selection.md](stage-2-cull-selection.md) | `cullQuoteForHerd`/`cullClassForHerd` now derive class and lateness from state. |
| 3. Engine price curve | [stage-3-engine-price-curve.md](stage-3-engine-price-curve.md) | Curve and default price have live callers; two outlets apply them differently. |
| 4. Standstill gate | [stage-4-standstill-gate.md](stage-4-standstill-gate.md) | Gate blocks real sales; still duplicated and not pre-observable in `get_observation`. |
| 5. Transport welfare | [stage-5-transport-welfare.md](stage-5-transport-welfare.md) | Payout multiplier and violation are live; mortality and one shrink figure are not settled. |
| 6. Sale call | [stage-6-sale-call.md](stage-6-sale-call.md) | `sellLivestock` is routed and caller prices are rejected; schema now exposes cull class inputs. |
| 7. Settlement ticket | [stage-7-settlement-ticket.md](stage-7-settlement-ticket.md) | Balanced cash posting, book-value removal and reputation are live. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | A cull mechanic scenario exists, but it exercises the other sale path. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-09 with gaps resolved since v1. |

## Cross-cutting facts

- `sellLivestock` is defined at `src/farmbench/tools/livestock/registry-livestock.ts:1255-1583`, reached via `manage_livestock action='sell'` → `LIVESTOCK_ACTION_HANDLERS.sell` (`:1576-1582`, registered at `src/farmbench/tools/livestock/livestock.ts:8-21`).
- `defaultCullPriceCentsPerHead` (`src/farmbench/engine/livestock-breeding.ts:136`) has live callers at `src/farmbench/tools/registry/animal-care.ts:749` and via `cullQuoteForHerd` (`registry-livestock.ts:1213-1237`); `cullPriceCurve` (`src/farmbench/engine/livestock-ration.ts`) is called at `registry-livestock.ts:1232,1313` and `registry-livestock-followups.ts:1010-1014`.
- `cullQuoteForHerd` (`:1213-1237`) calls `cullClassForHerd` (`src/farmbench/engine/livestock-cohorts.ts:1245`), which is also used by the observation culls slice (`src/farmbench/engine/observe-views.ts:544-565`).
- `saleGateForHerd` is defined at `src/farmbench/engine/livestock-cohorts.ts:1287` and called at `registry-livestock.ts:1389` with `(herd, treatments, ticks, animalIds)` — **without** the optional `gateContext`; standstill is instead checked separately via `arrivalStandstill` (`:1346`, defined at `src/farmbench/engine/livestock-husbandry.ts:942`). [[lat.md/compliance-trade#Food safety]]
- `transportWelfare` is called at `registry-livestock.ts:1474`; `mortalityHead` is echoed at `:1569` but not removed from the herd, and `recordSaleReputation` is now called at `:1533`.
- Book value is removed at `registry-livestock.ts:1514-1519` (`unitValue × head`, `herdValueRemovedCents` echoed at `:1560`) — the v1 NAV double count is fixed.
- The fallback schema for `manage_livestock` now includes `cullClass`, `monthsLate`, `head`, `unit` and `standstillDays`, but the tool description (`src/farmbench/tools/livestock/livestock.ts:13-18`) still does not advertise `cull_advice`. [[lat.md/tool-domains#Schema fallbacks]]
- `cull_livestock` is a second outlet at `src/farmbench/tools/registry/animal-care.ts:620-812`: it uses `defaultCullPriceCentsPerHead` only (no class curve), the unified `livestockSaleGate`, `removeHead` and no reputation call, and is the tool exercised by the committed `livestock_cull_auction` scenario (`docs/reference/scripted-year-baseline.json:211-218`).
- Clock: 4 phases × 365 days (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`). [[lat.md/simulation#Phase clock]]
