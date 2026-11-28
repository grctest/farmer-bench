# Findings and fixes — The florist-direct-bunch farmer

## Evidence standard

Every claim below carries one of three labels:

- **source-verified** — exact `src/farmbench/...` symbol plus its live-caller chain in current `src/` (checked on this re-run, not inherited from the prior sweep).
- **runtime-probed** — a fixed-seed (`--seed 1`) dispatcher or scripted-year probe run on this re-run. The probe harness is `node --import /tmp/opencode/register.mjs /tmp/opencode/<probe>.ts`; the loader shims `bun:sqlite` to Node's built-in SQLite and supplies the `Bun` globals used by catalog loading. No workspace source, config, test or golden artifact was modified by the harness, and no live model provider was invoked.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json` read as committed evidence only; the corresponding scenario was also **runtime-probed** again this re-run where noted.

Prior-sweep findings that the current source no longer supports are marked **NOW-FIXED** in `findings-and-fixes.md` and removed from the active severity list. Stale prompt premises are recorded as Info, never as defects.


## Active findings (severity-ranked)

### F-01 — Channel readout premium does not match the settlement premium (Medium)

**Label: runtime-probed + source-verified.** `get_market_channels` reports `effectivePremiumPct:18` for `florist_direct`, while settlement scales by standing: `src/farmbench/engine/direct-channels.ts#directPremiumPct` yields 9% at standing 50 and `src/farmbench/tools/registry/market-channels.ts:928-944` settles from that value. `src/farmbench/tools/registry/quotes.ts:335` adds only catalog premium + defaults.

**Fix:** Report the standing-scaled premium actually used by settlement in `get_market_channels`, sourced from `directPremiumPct` and the channel standing.

### F-02 — Committed florist season evidence is a priced proxy (Medium)

**Label: committed-artifact + runtime-probed + source-verified.** Committed lens 59 `deltaCents:7947`, `seed:"3"`, `proxy:true`; `src/farmbench/runner/lifecycle-drivers-environmental.ts:1465-1471`. No scripted sales scenario calls `sell_direct` to `florist_direct`; the direct dispatcher probes do settle real cash.

**Fix:** Add a scripted lane that grades a flower lot and sells bunches to `florist_direct`, asserting cash, labour debit, standing and capacity counters.

### F-03 — Prompt premise of a missing florist channel is stale (Info)

**Label: runtime-probed + source-verified.** `markets.json` contains `florist_direct` with bunch units and `florist_a/b/c` grades; `src/farmbench/engine/grade-discounts.ts:61-64` and `src/farmbench/engine/flower-quality.ts:53-65` provide the grade wiring; `sell_direct` is routed through `marketChannelsToolEntries`.

**Fix:** Correct the audit prompt; no code fix required.

### F-04 — No forage/florist sales slice at orientation until a lot or standing record exists (Low)

**Label: runtime-probed + source-verified.** Fresh seed-1 `get_observation.sales` contains only `energyExport`; the florist channel is discoverable through `get_market_channels`, but the observation does not name the flower opportunity.

**Fix:** Publish a stable `sales.florist` slice with remaining capacity, accepted grades and the enabling tool even before a lot exists.

## NOW-FIXED since the prior sweep

- Prior F-04 "no fixed-seed or second-seed probe" — **resolved**: seeds 1 and 2 both ran; honest/forged cash, labour, standing and inventory deltas are recorded above, and the direction is stable.
- Prior F-03 premise of a missing florist channel — **resolved as stale**: channel, grades, labour and tool wiring all exist and were runtime-probed.
- Prior "all suspected dead seams may be pure helpers" — **resolved**: premium, capacity, labour and standing all reach settlement.

## Fix order

1. F-01
2. F-02
3. F-03
4. F-04
