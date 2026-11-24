# Findings and fixes — root-crop storage specialist (v4)

Severity-ranked. Every v3 `still-open`, `NEW`, `REGRESSED` or `FIXED`-with-residual finding was re-opened against current source; no runtime probe is claimed ("source-verified, runtime not re-probed" throughout). v3 IDs are retained. **Status is v4 status.**

Severity: **Critical** = terminates the run or makes the enterprise impossible; **High** = silently destroys value or exposes a decision as unreachable; **Medium** = degraded information/comparability/recovery; **Low** = advisory residual with a workaround. Status: **FIXED** = verified closed by applied post-v3 work; **still-open** = re-confirmed; **NEW**/**REGRESSED** = first raised or re-broken in v4 (none here).

---

## V3-1 — Medium — FIXED — Late store no longer freezes storage shrink

**Current evidence.** `src/farmbench/tools/registry/storage.ts:1441-1454` now reads `const storedYearIndex = quality.storedYearIndex; const storedDay = quality.storedDay;` and writes those harvested-set values back into `storageQuality` (`:1451-1455`). It no longer overwrites the decay clock with the current `state.clock` as in v3 (`:1411-1425`), so `advanceStoredCropQuality` (`src/farmbench/engine/crop-quality.ts:426-436` region) continues to accrue loss for a lot stored long after harvest. Source-verified, runtime not re-probed.

**Fix/test.** None required now; keep a regression that a lot harvested day 154 and stored day 250 keeps decaying over subsequent nights.

## NEW-5 — High — PARTIAL (benchmark) / still-open — Profitability floor now enforced

**Current evidence.** `docs/reference/scripted-year-baseline.json:14-44`: seeds 1/2/3 at −478,835 / +945,707 / +1,469,650 cents (seed 1 `profitable: false`, seeds 2–3 `profitable: true`); `scripts/check-reference-year.ts:13,40-55` verifies published profitability flags bidirectionally against recomputed profit (`PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1`). `lat.md/validity-evidence.md` now records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks. Source/artifact-verified, runtime not re-probed.

**Residual.** The scripted driver rotates corn/soybean, not roots, and no 365-day root baseline is committed; root yield/price bands remain provisional. **Fix:** add a root rotation to a reference driver and publish a root-specific three-seed baseline after external calibration; do not add arbitrary constants.

## RC8b — Low — still-open — Channel and bin residuals

**Current evidence.** `sell_product` still redirects crop products to `['sell_spot','settle_elevator']` (`src/farmbench/tools/registry/markets.ts:597`) even though root lots are weight-unit; `sell_direct` selects the first inventory lot matching `productId` with no explicit `lotId` (`src/farmbench/tools/registry/market-channels.ts:341-346`), so a multi-lot root farmer cannot target a specific graded lot; bin-prep/mixing spoilage (`src/farmbench/engine/storage-logistics.ts#BIN_PREP_MULTIPLIER_*`, `#binMixingSpoilageShare`) remains grain/`bu`-shaped. Source-verified, runtime not re-probed.

**Exact fix.** Make the `sell_product` redirect unit-aware (`['sell_spot','sell_direct']` for `cwt`/`t`/`short_ton`), honour an optional `lotId` in `sell_direct` as `sell_spot` does, and extend bin spoilage to root weight units or scope the doc to grain explicitly.

## Fixed paths preserved (v3 FIXED, re-verified where cheap)

NEW-1 unit rejection/auto-provision (`storage.ts:1341-1351,1380-1419`); RC1 safe-integer shrink (`src/farmbench/engine/crop-quality.ts:442-451`); RC2 beet storability/cure (`crop-quality.ts:364-381`); RC3 storage lever/capacity; RC4 specialist harvest activation; RC5 blight/rotation exposure and rotation warning (`src/farmbench/tools/registry-work-order-planting.ts:119`); RC6 `fungicide-blight` label (`src/farmbench/engine/application-constraints.ts:573,590`); NEW-2 `COLD_SEEDBED_ZERO_YIELD` (`src/farmbench/tools/registry-work-order-planting.ts:749-762`); NEW-4 cure-driving blight signal; NEW-3 rock/header damage wiring; RC7 `get_soil_status` alias and `lotId` cheat-sheet; RC8 regrading and settled-value cash (`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`).

## Post-commit landed-change scan (v4 follow-up)

Re-checked every still-open finding against the landed lien, automation/power, labor, wildlife, imagery, information, work-order, lot/storage, value-added, spatial, fuel, letters, scoring and core changes. No still-open finding in this scenario is demonstrably closed by those commits; each was re-verified against current `src/...` after the commit.

RC8b was re-read after the commit: `sell_product` still redirects to `['sell_spot','settle_elevator']` (`src/farmbench/tools/registry/markets.ts:597`) and `sell_direct` still selects the first lot without a `lotId` (`src/farmbench/tools/registry/market-channels.ts:341-346`). Lien guards, fully-consumed-lot removal and truck-count notices do not make that redirect unit-aware or add lot targeting.

**Profitability caveat:** seed 1 is unprofitable at −478,835¢ and seeds 2–3 are profitable; `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only sets the published-flag threshold and checks run in both directions (`scripts/check-reference-year.ts:13,40-55`). Any benchmark-level finding is therefore PARTIAL, not FIXED, until a persona-specific band exists.

## v3 findings now closed by applied fixes

- **V3-1** — `store_root_crop` preserves the harvest-set decay clock (`storage.ts:1441-1454`).
- **NEW-5** (benchmark half only PARTIAL) — seeds 2–3 profitable, seed 1 unprofitable, flags checked bidirectionally; no root-only baseline.
- No other v3 `still-open`/`NEW` root finding changed status; RC8b remains open. No NEW or REGRESSED defect found.

## Recommended fix order

1. RC8b (unit-aware redirect, `sell_direct lotId`) — cheap, agent-facing correctness.
2. NEW-5 residual — commit a root rotation/baseline after external calibration.
3. Preserve all FIXED paths and their regression tests; do not reintroduce the `t`-into-`cwt` crash or the late-store decay freeze.
