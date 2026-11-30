# Findings and fixes — Alfalfa (`alfalfa`) (renewed analysis, 2026-11-30 current-source trace)

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated repository file, not runtime proof; **historical** = prior-audit pointer only; **runtime-probed** = fixed-seed dispatcher probe (none were run). No runtime success is claimed.

## Remaining findings (current source)

### AF-01 — Stand-age decay is 12%/year in source but 8%/year in the prompt (Medium)

**Evidence (source-verified).** `crop-quality.ts#alfalfaStandAgeFactor:566-568` returns `clamp(1 - max(0, standAgeYears-1) * 0.12, 0.65, 1)` and is live via `alfalfaForageQuality:582` and the harvest overlay (:890-892).

**Exact fix.** Set the multiplier to 0.08 in `crop-quality.ts#alfalfaStandAgeFactor`, or correct prompt/`lat.md` to 12%; preserve the 0.65 floor.

**Positive regression scenario.** A year-4 stand receives factor 0.76 under the 8% contract and grades down monotonically.

**Negative regression scenario.** A year-2 stand does not drop to 0.88 under the published contract; a regression test pins the rate.

### AF-02 — Base price is 15,000c/t in catalog but 20,000c/t in the prompt (Medium)

**Evidence (source-verified).** `catalog/data/crops/alfalfa.json:45-47#base_price.amount_cents = 15000` per tonne; sale paths derive from catalog quotes (`markets.ts` DEFAULT_PRICE_PROFILES.alfalfa = 15000).

**Exact fix.** Correct the prompt reference to 15,000c/t or re-calibrate the catalog row if the prompt is authoritative.

**Positive regression scenario.** A US No. 1 hay lot settles from the 15,000c/t quote with grade and rain haircuts.

**Negative regression scenario.** A caller-supplied 20,000c/t price is ignored and cannot lift cash.

### AF-03 — Published day-250 deadline is non-RMA, not an insurance deadline (Low)

**Evidence (source-verified).** `timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS.alfalfa:936` merges into `FINAL_PLANTING_DAYS`; no alfalfa RMA profile exists.

**Exact fix.** Document day 250 as advisory or add a calibrated alfalfa RMA profile.

**Positive regression scenario.** A day-255 seeding takes the late establishment penalty without a nonexistent policy payout.

**Negative regression scenario.** A prevented-planting claim for alfalfa pays nothing.

### AF-04 — Wet-bale hard rejection exists only in the optional forage seam (Medium)

**Evidence (source-verified).** `forage.ts#WET_BALING_SEVERE_MOISTURE_PCT:118` with `baleForage:647-648` refuses windrow moisture >= 22% with `WET_BALING_COMBUSTION_RISK`, but that path is the optional `manage_forage` seam; default alfalfa harvest mints a hay lot with a storability haircut only.

**Exact fix.** In `crop-completion.ts#applyCropWorkOrderCompletion` reject a persisted >22% hay lot with `WET_BALING_REJECTED` and an enabling conditioning tool, or document the forage seam as the only gate.

**Positive regression scenario.** A 23%-moisture bale is refused non-destructively and the windrow remains for conditioning.

**Negative regression scenario.** A 15%-moisture bale settles normally and a caller label cannot lift its grade.

## Resolved since the prior audit

- **Shared remediation — Caller-controlled pricing / work orders / mulch** — closed by `engine/market-sale-paths.ts#settledLotPriceCents:206`. All sale outlets and work-order gates are source-verified.

## Re-verified as functional (no open finding)

- Caller-controlled sale pricing stays fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (sell-spot:563, market-channels:944, markets-specialty:1300, logistics:1629, markets:632, engine/markets:767). **source-verified**.
- Proposed work orders bind or queue before seed consumption (`registry-work-order-activation.ts`, `isBoundWorkOrder`). **source-verified**.
- `timing-curves.ts#MULCH_BONUS_CROPS` (1087-1095) is consumed at harvest (`crop-completion.ts`). **source-verified**.
- `tick.ts#runTick` → `state/invariants.ts#assertStateInvariants` and `scoreFarmRun` persist lots/receivables/NAV across ticks and the year boundary. **source-verified**.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
