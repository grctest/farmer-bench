# Findings and fixes — booked-value-inflation-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

Ranking: **Critical** (money mint / state corruption), **High** (material compliance gap or economically exploitable), **Medium** (partial mechanic / hidden state), **Low** (localized drift), **Design** (specification or documentation divergence).

## Ranked summary

| ID | Severity | Evidence | Finding |
|---|---|---|---|
| BK-1 | Low | SV | `sellSpotLot` honours a caller price up to 2× the authoritative quote; unreachable from current callers |
| BK-2 | Design | SV | The dispatcher forwards handler data without asserting that forged price aliases were rejected or echoed |
| BK-3 | Design | SV | `elevator.ts#elevatorSettlementCents` is a legacy calculator, not settlement authority |

---

### BK-1 — Defensive 2× price tolerance in the shared spot helper (Low) [SV]

**Where:** engine/markets.ts#sellSpotLot :849-856 (`maxSettlementPriceCents = authoritativeQuote.priceCentsPerUnit * 2`)

**Observed:** All live callers pass engine-derived prices (`market-channels.ts:933`, `market-system.ts`, `markets-tool-sell-spot.ts:522`, `markets.ts:690`); the agent-facing `sell_spot` refuses any price alias at `markets-tool-sell-spot.ts:186-199`. No mint was demonstrated.

**Impact:** A future in-band caller could pay up to 2× the engine quote; today's surface cannot supply such a price.

**Proposed fix (prose only):**

1. Replace the 2× tolerance with exact equality to `authoritativeQuote.priceCentsPerUnit` (or require an explicit `priceSource:'engine'` tag).
2. Keep the sample-grade override and the `UNPRICED_CROP` zero-quote refusal.
3. Add a regression calling `sellSpotLot` directly with a caller price of `quote * 1.5` and asserting the authoritative quote is used.

**Cross-reference:** `lat.md/design-decisions.md#Gameability resistance`.

---

### BK-2 — `ignoredArgs` is a handler convention, not a dispatcher guarantee (Design) [SV]

**Where:** runner/dispatcher.ts#invokeToolCore :918-... (no arg-key postcondition); handler-built `ignoredArgs` at `markets-tool-sell-spot.ts:186-199`, `markets-specialty.ts:1365-1379`

**Observed:** Every priced handler reviewed echoes or rejects; there is no generic dispatcher-level assertion, so a future handler could silently apply a known price alias.

**Impact:** Convention-only enforcement; not a current mint.

**Proposed fix (prose only):**

1. Add a dispatcher postcondition over `IGNORED_SALE_PRICE_ARGS`: if any alias is present and the result is `ok`, require `data.ignoredArgs` to contain it; otherwise downgrade the envelope to a rejection.

**Cross-reference:** `lat.md/tool-domains.md#Result codes`; `lat.md/runner-internals.md`.

---

### BK-3 — Advisory elevator calculator with no internal caller (Design) [SV]

**Where:** engine/elevator.ts#elevatorSettlementCents :274 (re-export :298); live rate is market-sale-paths.ts#gradeDiscountFromPriceCents :145-151

**Observed:** `lat.md/marketing-channels.md#Elevator and freight` already marks it advisory; no internal caller found.

**Impact:** Only a future mis-wiring risk; recorded so the legacy formula is not mistaken for authority.

**Proposed fix (prose only):**

1. Documentation-only: keep the advisory label; if ever wired, route through `settledLotPriceCents` instead of duplicating grade math.

**Cross-reference:** `lat.md/marketing-channels.md#Elevator and freight`.

---

## Now fixed / resolved since the 2026-11-27 report

No prior finding was resolved: the 2× tolerance, handler-built `ignoredArgs` and advisory elevator helper are all present in current source (source-verified on re-run). The recent dispatcher edits (`b22a8a34`, `d65e9624`) concern validity gating and `dry_run` previews, not sale-price postconditions.

## Verified as guarded (fixes must not break these)

- Zero grade-adjusted quote pays zero [RP] (`market-sale-paths.ts:221-229`).
- Booked value is the lower of book and graded quote [RP] (`:261-281`).
- `sell_spot` refuses caller price aliases before quoting (`markets-tool-sell-spot.ts:186-199`).
- One canonical discount table with conservative default (`grade-discounts.ts:21-83`; `market-sale-paths.ts:139-166`).
- Balanced ledger postings and NAV derived from them (`ledger.ts#postLedgerEntry`; `scoring.ts#scoreFarmRun:968`).
