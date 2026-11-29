# Findings and fixes — Alfalfa (perennial forage) (`alfalfa`)

Severity rubric: **Critical** (core-loop blocker/state corruption/money mint), **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized schema/document/helper drift).

Every current finding is **source-verified** against the checked-out source. Prior text in this folder is a `committed-artifact` (2026-11-28) kept only to preserve IDs; no runtime probe was run.

## AF-01 — Stand-age decay is 12%/year in source but 8%/year in the prompt

**Severity:** Medium. **Evidence class:** source-verified.

**Evidence:** `alfalfaStandAgeFactor` returns `clamp(1 - max(0, standAgeYears-1) * 0.12, 0.65, 1)` (crop-quality.ts:534-537) and is live via `alfalfaForageQuality` (:540-560) and the harvest overlay (:857-879). The prompt specifies 8%/year after year 1 with the same 0.65 floor. The mechanic is wired; the published magnitude is not.

**Exact fix:** Set the multiplier to 0.08 in `crop-quality.ts#alfalfaStandAgeFactor`, or correct prompt/`lat.md` to 12%; preserve the 0.65 floor.

**Regression scenarios:**

- Positive: A year-4 stand receives factor 0.76 under the 8% contract and grades down monotonically from year 1.
- Negative: A year-2 stand does not drop to 0.88 under the published contract; a regression test pins the chosen rate.

## AF-02 — Base price is 15,000¢/t in catalog but 20,000¢/t in the prompt

**Severity:** Medium. **Evidence class:** source-verified.

**Evidence:** `alfalfa.json#base_price.amount_cents = 15000` per tonne (`spot_reference`), while the prompt states 20,000¢/t. Sale paths derive from catalog/market quotes (market-sale-paths.ts:205-290; markets.ts DEFAULT_PRICE_PROFILES.alfalfa=15000). Source-verified stale prompt figure.

**Exact fix:** Correct the prompt reference to 15,000¢/t or re-calibrate the catalog row if the prompt is authoritative.

**Regression scenarios:**

- Positive: A US No. 1 hay lot settles from the 15,000¢/t quote with grade and rain haircuts.
- Negative: A caller-supplied 20,000¢/t price is ignored and cannot lift cash.

## AF-03 — Published day-250 deadline is non-RMA, not an insurance deadline

**Severity:** Low. **Evidence class:** source-verified.

**Evidence:** `NON_RMA_FINAL_PLANTING_DAYS.alfalfa = 250` (timing-curves.ts:915) merges into `FINAL_PLANTING_DAYS`; no alfalfa RMA prevented-planting profile exists (calibrated-finance.ts). The prompt calls it an RMA deadline.

**Exact fix:** Document day 250 as advisory or add a calibrated alfalfa RMA profile.

**Regression scenarios:**

- Positive: A day-255 seeding takes the late establishment penalty without paying from a nonexistent policy.
- Negative: A prevented-planting claim for alfalfa pays nothing.

## AF-04 — Wet-bale hard rejection exists only in the optional forage seam

**Severity:** Medium. **Evidence class:** source-verified.

**Evidence:** A hard wet-bale refusal does exist — `forage.ts#baleForage` returns `WET_BALING_COMBUSTION_RISK` when windrow moisture ≥ 22% (forage.ts:646-648, constant :117-119) — but only in the optional `manage_forage` seam. The default alfalfa harvest completion applies `alfalfaForageQuality` and a storability haircut (crop-quality.ts:857-885) and mints a hay lot via `harvestToInventory` with no severe-moisture refusal. The prompt's hard gate is therefore reachable only through a secondary enterprise path.

**Exact fix:** In `crop-completion.ts#applyCropWorkOrderCompletion`, reject a hay lot whose persisted moisture exceeds the 22% severe band with `WET_BALING_REJECTED` plus an enabling conditioning tool, or document the forage seam as the only wet-bale gate.

**Regression scenarios:**

- Positive: A 23%-moisture bale is refused non-destructively and the windrow remains for conditioning.
- Negative: A 15%-moisture bale settles normally and a caller label cannot lift its grade.

## Now-fixed items (removed from the current finding count)

- Per-cut GDD (5/30 °C, 1,000 °C-days), null N credit/reference, 17.5 lb/ac seed and 0.5 stand fraction load (source-verified).
- `alfalfaEstablishmentFactor` is live at planting (crop-completion.ts:901); `refinedRotationQualityFactor` gives +2% after soybean/alfalfa/cover_mix (crop-quality.ts:606-611) and -0.05 weed pressure (:1395-1406).
- Alfalfa field status publishes stand age, stand-age factor, expected cuts, cut index and forage stage (observability.ts:866-882).
