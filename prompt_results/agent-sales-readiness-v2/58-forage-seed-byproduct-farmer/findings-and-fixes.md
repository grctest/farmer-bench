# Findings and fixes — The forage-seed-byproduct farmer

## Evidence standard

Every claim below carries one of three labels:

- **source-verified** — exact `src/farmbench/...` symbol plus its live-caller chain in current `src/` (checked on this re-run, not inherited from the prior sweep).
- **runtime-probed** — a fixed-seed (`--seed 1`) dispatcher or scripted-year probe run on this re-run. The probe harness is `node --import /tmp/opencode/register.mjs /tmp/opencode/<probe>.ts`; the loader shims `bun:sqlite` to Node's built-in SQLite and supplies the `Bun` globals used by catalog loading. No workspace source, config, test or golden artifact was modified by the harness, and no live model provider was invoked.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json` read as committed evidence only; the corresponding scenario was also **runtime-probed** again this re-run where noted.

Prior-sweep findings that the current source no longer supports are marked **NOW-FIXED** in `findings-and-fixes.md` and removed from the active severity list. Stale prompt premises are recorded as Info, never as defects.


## Active findings (severity-ranked)

### F-01 — `sell_forage` silently ignores caller prices instead of reporting them (Medium)

**Label: runtime-probed + source-verified.** Seed-1 sales with `priceCents:999999` and `priceCents:1` both settled at engine quotes (14c/kg, 22c/kg) with no `ignoredArgs` in the result. `src/farmbench/tools/registry/markets.ts:513-647` never reads a price argument, while `sell_product` at `:684-686` echoes `FINISHED_GOOD_PRICE_ARGS`.

**Fix:** Add an `ignoredArgs` list for price aliases in `sell_forage` so an agent can confirm rejection without guessing.

### F-02 — Committed 365-day lane never exercises the RFV test (Medium)

**Label: runtime-probed + committed-artifact + source-verified.** Seed-1 `forage_byproduct_sale` toolCodes = only `sell_forage`; committed lens 58 `deltaCents:55910`, `seed:"3"`, `metric:"cash"`; `src/farmbench/runner/lifecycle-drivers-environmental.ts:1425-1434` injects value/grade. The direct probe proved RFV moves price (14c vs 22c).

**Fix:** Add a lane that orders `manage_forage action:"test"`, advances past turnaround, then sells and asserts a changed price per kg.

### F-03 — No seed or byproduct revenue path is correct by design (Info)

**Label: source-verified + runtime-probed.** `src/farmbench/engine/input-market.ts:296-303` prices seed deposits as costs; `src/farmbench/engine/diversified-enterprises.ts#byproductSaleGate` refuses seed and digestate; no `sell_seed` tool is reachable. The dispatcher exposes only hay/silage forage sales.

**Fix:** No code change; document the verified absence so agents stop probing for a nonexistent outlet.

### F-04 — No forage sales slice at orientation before a lot exists (Low)

**Label: runtime-probed + source-verified.** Seed-1 `get_observation.sales` contains only `energyExport`; `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` prunes empty slices, so `sell_forage` must be discovered from `manage_forage action:"status"` or the tool list.

**Fix:** Publish a stable `sales.forage` slice with the enabling tool even when no lot exists, as the ecosystem slice does once enrolled.

## NOW-FIXED since the prior sweep

- Prior F-04 "no runtime probe" — **resolved**: seed-1 hay/RFV dispatcher probes and the scripted year now run.
- Prior framing "seed/byproduct have no revenue path" — **confirmed as correct design**, recorded as Info F-03 rather than a defect.

## Fix order

1. F-01
2. F-02
3. F-03
4. F-04
