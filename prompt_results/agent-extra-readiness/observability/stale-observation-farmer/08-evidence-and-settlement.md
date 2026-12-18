# Stage 8 - Evidence and settlement

**Verdict: WORKS-WITH-GAPS.** The freshness mechanic is not cosmetic - it changes
agronomic settlement and a priced ecosystem-credit input - but no shipped
365-day driver exercises it, so there is no end-to-end season artifact proving
the loop.

**Evidence:** source-verified; committed-artifact (tests and reference artifact read as text); runtime-probed: none.
**Design references:** `lat.md/runner-scripts.md#Scripted farm driver`,
`lat.md/validity-evidence.md#Baselines`, `lat.md/scoring.md#NAV and outcomes`.

## What works (traced statically)

The full chain exists in the 365-day engine:

1. `order_imagery` -> `orderImagery` stores a dated, noisy reading with
   `confidence` (`src/farmbench/engine/imagery.ts`, imagery.ts:142-243).
2. `get_imagery_status` / `imageryAlerts` expose `fresh`, `daysToExpiry`,
   `expiresAt` and stale/expiring alerts (registry/imagery.ts:82-107;
   imagery.ts:364-381), and the alerts reach the per-round observation
   (`src/farmbench/engine/observe-views.ts:5055`).
3. `apply_imagery_prescription` refuses a stale reading and writes zone VRI
   factors (imagery.ts:264-346).
4. An irrigation pass settles those factors into `effectiveMm` and soil water
   (`src/farmbench/engine/water-rights.ts:1888-1910`).
5. Independently, a fresh imagery order lowers measurement uncertainty for a
   remote-sensing ecosystem credit claim
   (`src/farmbench/engine/ecosystem-markets.ts`, ecosystem-markets.ts:381-393
   and 595-606).

So staleness changes a decision and a settled value, which satisfies the
"distinguishable, not cosmetic" bar at the helper/settlement level.

Committed evidence that exists:

- `tests/unit/engine/imagery.test.ts` covers noisy bounds, seed replay, bounded
  advice, a real VRI mutation, the stale and no-zone refusals, the pre-expiry
  alert and the expired/expiring severity split.
- `tests/unit/entity-readiness/contractors-lawyer.test.ts:397-418` pins the
  inclusive `infoNotExpired` boundary.
- `tests/unit/engine/enh-slice-20.test.ts:114-158` pins cross-year expiry and
  the legacy invariant.
- `tests/unit/helper-readout-wiring.test.ts:81-107` drives `order_imagery` and
  `get_imagery_status` through the dispatcher and checks the reported
  `daysToExpiry`.

## What is broken or missing

### No 365-day driver exercises imagery (Low, F16)

A grep of `src/farmbench/runner/` and `scripts/` finds no `order_imagery`,
`apply_imagery_prescription` or `get_imagery_status` call outside tests.
`runScriptedFarmYears` (`src/farmbench/runner/scripted.ts`) never buys imagery,
and the committed reference year (`docs/reference/scripted-year-baseline.json`,
all three seeds unprofitable per `lat.md/validity-evidence.md`) contains no
imagery decision. The lifecycle drivers and personas do not touch it either. A
fixed-seed 365-day run therefore produces no observable evidence about this
mechanic unless the model happens to discover and use it.

### The loop cannot complete through the provider surface (High, F1/F2)

Even if a driver wanted to use it, the assembled provider schemas omit
`product_id` and `order_id` (Stage 1), so a native tool-calling agent cannot
express the two calls. This is the main reason the end-to-end evidence does not
exist.

### The order ledger is not a retention policy (High, F3)

Twelve orders is a lifetime cap with no pruning; after it, the mechanic is dead
for the remaining season (imagery.ts:52, 153-156; no prune writer in `src/`).

## Fix

- Complete the schema fixes (F1/F2), then add a bounded scripted-year or
  lifecycle-driver step that buys one reading, reads status across the warning
  window, applies it once, and settles one irrigation pass - a cheap end-to-end
  reference, not a full season sweep.
- Prune or dismiss expired orders (F3/F5) so the loop stays usable for a year.
- Add a regression around `apply_imagery_prescription` being charged once (F6).
