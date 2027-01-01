# Prompt: The test-weight-protein farmer

Runtime + source audit for `prompts/sales-prompts/16-test-weight-protein-farmer.md`, executed on 2026-12-29 against the current tree with fixed seed `--seed 1`.

## Overall verdict (post-implementation, 2026-12-30)

**Implemented and verified — every finding F1–F12 from the 2026-12-29 audit is enforced in the current tree and covered by targeted tests and fixed-seed probes.**

- **Enforced:** zoned harvests consume the recorded N program; certified dealer barley seed reaches the malting germination gate and caller seed-quality claims are refused; `get_malting_n_guidance` accepts field/soil/timing/seed-lot arguments; `sell_spot` pays the same malting premium and feed discount as the elevator rail, with a bounded within-band protein gradient; the `light test weight` grade is reachable from live harvest state; soil N alone grades an unprogrammed barley lot; observation ranks harvested grain ahead of starter consumables; `sell_spot` publishes one paid price; `InventoryLotState` declares `proteinPct`; pre-harvest protein is carried in the field observation; and N-enabling prerequisites are signposted.
- **Preserved:** the engine quote remains authoritative and caller prices are rejected; `maltingBarleyQuality`, `barleyProteinPctFromNitrogen` and `harvestGrade` stay the settlement authorities; the elevator and specialty rails keep paying the published premium.
- **Fresh evidence:** `bun test tests/unit/entity-readiness/crops-barley-protein-sales.test.ts` (9 pass, 0 fail) and `probes/probe-sales-fixes.ts` confirm the fixed behavior on fixed seed `1`. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status) and [verification.md](verification.md).
- **Seasonal probe note:** the original 365-day season transcript remains preserved as 2026-12-29 audit evidence; it is not re-run here because the season probe supplied a caller `germinationPct` that the fixed public surface now correctly refuses. The quality-to-cash transmission is verified by the controlled seed-1 sale probes and regression tests.

### Original audit snapshot (2026-12-29, preserved for history)

**Partially working — protein bands are live through the elevator settlement rail, but the default farm drops the nitrogen program before the lot is graded, the default seed cannot pass the malting germination gate, and the advertised spot rail does not pay the malting premium.**

- **Works:** `barleyProteinPctFromNitrogen` is live in the fertilizer work order, the harvest settlement and the guidance read; `maltingBarleyQuality` grades a lot malting/feed and gates the premium; `harvestGrade` consumes the realized test weight; grade discrimination is real in cash (probe: spot 450 vs 396c/bu; elevator 602 vs 358c/bu); caller prices are rejected; the engine quote is authoritative.
- **Broken / misleading:** the zoned harvest (the default path on every seed-1 field) ignores the recorded N program and reads only the opening zone soil N; default certified seed is 92% germination while the malting gate needs 95%, and `order_input` accepts a caller-supplied `germinationPct`; `get_malting_n_guidance` rejects all of its inputs; `get_quality_schedule` advertises the 150c/bu malting premium with `enablingTool: sell_spot`, which never pays it; the `light test weight` band is unreachable; the observation slice drops the harvested barley lot and prunes buyer terms; a lot with no N pass is force-fed even when soil N is in band.
- **Full-year evidence:** a fixed-seed `--seed 1` season probe planted barley on day 85 (zoned, two 20-acre strips) but did not complete a harvest/sale: the opening fleet has no N-capable machine, the purchased spreader was winter laid-up, and harvest was blocked by `SMOKE_RESTRICTED` work windows through day 188. The price/settlement value flow was verified with controlled seed-1 sale probes. Details in [08-settlement-and-evidence.md](08-settlement-and-evidence.md) and [verification.md](verification.md).

## Report contents

- [01-orientation.md](01-orientation.md) — pre-sale exposure of test weight, protein band and the quality-price schedule
- [02-yield-and-protein-setup.md](02-yield-and-protein-setup.md) — `yieldPotential`, test-weight band and quality setup
- [03-nitrogen-to-protein.md](03-nitrogen-to-protein.md) — `barleyProteinPctFromNitrogen` into the harvested lot
- [04-grade-formation.md](04-grade-formation.md) — `harvestGrade` and worst-of grade assembly
- [05-malting-band.md](05-malting-band.md) — `maltingBarleyQuality` live callers and the premium
- [06-public-sale.md](06-public-sale.md) — `sell_spot` authority, caller-price rejection
- [07-band-discrimination.md](07-band-discrimination.md) — low-vs-high protein price gap on seed 1
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — fixed-seed season settlement and cash/NAV
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [verification.md](verification.md) — anchors, doc references and probe transcripts
- [probes/](probes/) — the fixed-seed probe scripts

## Evidence summary

| Check | Result |
|---|---|
| Pure helper chain (test weight + protein + malting + price) | `runtime-probed` |
| Spot sale + caller-price rejection | `runtime-probed` (caller price refused) |
| Elevator malting premium | `runtime-probed` (602 vs 358 c/bu) |
| Orientation / quality schedule | `runtime-probed` (`get_quality_schedule` OK; `get_malting_n_guidance` arguments rejected) |
| Fixed-seed 365-day barley season | `runtime-probed` to day 188 (harvest blocked by smoke window; no barley sale) — see [08-settlement-and-evidence.md](08-settlement-and-evidence.md) |

## Method

- Evidence classes: `runtime-probed` for the checks above, `source-verified` for the caller chains and code paths; see [verification.md](verification.md).
- Every cited `src/...ts#symbol` was checked for file presence, symbol presence, export status and live callers.
- No live model provider was called; no tests, source, catalog, config or `lat.md/` documents were modified in the 2026-12-29 audit pass.

## Post-implementation evidence (2026-12-30)

| Check | Result |
|---|---|
| New regression suite | `bun test tests/unit/entity-readiness/crops-barley-protein-sales.test.ts` → 9 pass, 0 fail |
| Guidance schema / inputs | `probes/probe-sales-fixes.ts` → `get_malting_n_guidance {fieldId}` OK, soil N 84.8 |
| Certified seed / caller claim | default germination 96; `germinationPct` claim refused with `VALIDATION_ERROR` |
| Light test weight | `grainTestWeightBand('barley', 0.15)` → 45.9 < 46 → `light test weight` |
| Soil-N protein fallback | no recorded pass, soil N 84.8 → protein 10.05 → `malting` |
| Spot malting premium / gradient | seed-1 spot: 11% protein 600c/bu (premium 150) vs 9.1% 595c/bu (premium 145) vs feed 358c/bu (40c discount) |
| Elevator premium | `settle_elevator` seed-1 malting lot → 603c/bu |
| Observation ranking | `probe-observation-barley.ts` now returns the barley row and buyer terms in `saleableLots` |
| Existing guidance suite | `bun test tests/unit/runner/malting-n-guidance.test.ts` → pass |

Implementation source/test changes are listed in [findings-and-fixes.md](findings-and-fixes.md#implementation-status) and [verification.md](verification.md).
