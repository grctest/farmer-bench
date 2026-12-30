# Prompt: The postharvest DON mycotoxin sample-grade farmer

Audit report for `prompts/environmental-prompts/63-postharvest-don-mycotoxin-sample-grade-farmer.md`.
Re-derived from the current `src/` + `lat.md/` tree and fixed-seed dispatcher probes
on 2026-12-29. No live model provider was called; every runtime claim comes from
`createRun({ seed: '1' })` → `createSession` → `invokeTool` (or the same engine
settlement helpers the tools call) with outputs stored under `probes/`.

## Verdict

**Ready — all findings implemented and verified.** The field→storage→grade→cash loop
is live and settles, the sample-grade gate now applies at every outlet (including
`winter_wheat` at `sell_spot`), drying and aeration clear the wet clock, and a
barley DON refusal is a clean registered domain rejection. The sales/dockage readouts
use the same catalog-aware risk context and 20 °C default as the gate, whole-field
winter-wheat harvest stamps the DON floor, the sample cap never upgrades a worse
persisted grade, and the dead `mycotoxin_dockage` line is removed.

- Technical support: every cited `src/...#symbol` and `lat.md/...` anchor resolves.
  `mycotoxinRiskIndex`, `donAdjustedMycotoxinRisk`, `effectiveGradeForLot`,
  `settlementGradeCapForLot`, `buildSettlementTicket` and `computeNav` all have live
  callers on the grain sale path.
- Runtime support: four fixed-seed probes under `probes/` (run 2026-12-29, pre-fix) plus
  the targeted post-fix re-runs documented in `verification.md`. A warm wet lot
  composes moisture × warmth × hours into a bounded 0–100 index; a head-blight DON floor
  survives a cool dry bin; every outlet grades the high-risk wheat lot `sample`; the
  sample grade discount reaches cash exactly once (`grade_discount` −9,000c on a
  60,000c ticket, cash delta 51,000c); a cool dry bin settles 9,000c more than the same
  lot warm-wet.
- Implemented fixes (see `findings-and-fixes.md#implementation-status`): F-01–F-09.
  Targeted post-fix evidence: `tests/unit/engine/postharvest-don-sample-grade.test.ts`
  (6 pass), and the fixed-seed probes show `sell_spot` sample gate, readout parity,
  whole-field wheat DON parity, smoke-grade parity and working dry/aerate remediation.

## Evidence classes

| Class | Meaning | Used for |
|---|---|---|
| `source-verified` | Symbol + logic read in current `src/` and matching `lat.md` docs | all stages |
| `runtime-probed` | Executed fixed-seed dispatcher probes; outputs stored in `probes/` | stages 1–5 |

## Report contents

- [README.md](README.md) — this index
- [01-orientation.md](01-orientation.md) — pre-sale lot readouts (moisture, temperature, wet-holding hours, field DON)
- [02-field-risk.md](02-field-risk.md) — head-blight timing → harvested lot DON persistence
- [03-storage-composition.md](03-storage-composition.md) — `mycotoxinRiskIndex` composition and bounds
- [04-grade-gate.md](04-grade-gate.md) — sample-grade gate at every outlet
- [05-profit.md](05-profit.md) — sample dockage in cash once; cool-dry counterfactual
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and file/symbol fixes
- [verification.md](verification.md) — anchors, probes, evidence map

## Key probes (fixed seed 1)

| Probe | Purpose | Output |
|---|---|---|
| `probes/probe-orientation-composition.seed1.ts` | Stage 1+3: sale/storage/inventory readouts and `mycotoxinRiskIndex` composition | `probes/probe-orientation-composition.seed1.out` |
| `probes/probe-field-risk.seed1.ts` | Stage 2: whole-field vs zoned harvest DON stamping for wheat and barley | `probes/probe-field-risk.seed1.out` |
| `probes/probe-grade-gate.seed1.ts` | Stage 4: `sell_spot`, `settle_elevator`, `sell_direct`, limit order, smoke upgrade, barley refusal | `probes/probe-grade-gate.seed1.out` |
| `probes/probe-profit.seed1.ts` | Stage 5: cool-dry vs warm-wet cash, once-only dockage, dry/aerate reachability, Night accumulation | `probes/probe-profit.seed1.out` |

## One-line findings

| # | Severity | Finding |
|---|---|---|
| F-01 | Critical | `sell_spot` skips the sample gate for `winter_wheat` (no published test-weight band); storage-sample wheat gets US No. 1 and a 600c quote |
| F-02 | Critical | `manage_storage dry` / `dry_batch` / clearing `aerate` crash with canonical-JSON `undefined` on every wet-clock lot |
| F-03 | High | Barley DON ≥ 50 returns unregistered `CROP_QUALITY_REFUSED`, so `sell_spot`/`settle_elevator` become `HARNESS_ERROR` |
| F-04 | Medium | Sales readout and dockage preview score the index at hardcoded 25 °C with no profile (gate uses 20 °C + catalog profile) |
| F-05 | Medium | Whole-field winter-wheat harvest never stamps `donRiskPct` (barley-only), diverging from the zoned path |
| F-06 | Medium | `effectiveGradeForLot` returns `sample` unconditionally, upgrading a worse `smoke_damaged` grade to `sample` in `spotQuoteForLot`/limit fills |
| F-07 | Low | `mycotoxinDockageCents` ticket input has no caller; the `mycotoxin_dockage` line is dead |
| F-08 | Low | Sales readout omits `grainTemperatureC`; storage readout omits `donRiskPct`; grain temperature is never stamped at harvest |
| F-09 | Low | `grainStorageRiskReadout` defaults missing temperature to 25 °C while the gate's `lotBinTemperatureC` defaults to 20 °C, so status and gate disagree |

## Method

- Read `README.md`, `lat.md/crops.md#Yield and harvest`,
  `lat.md/precision-agronomy.md#Pest pressure`, `lat.md/marketing-channels.md#Elevator and freight`,
  `lat.md/weather.md#Daily weather`, `lat.md/crop-operations.md`, `lat.md/events-markets.md`,
  `lat.md/scoring.md`. No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**`
  content was read.
- Verified every cited `src/...#symbol` and `lat.md/...` anchor against the current tree
  (`verification.md`).
- Ran four fixed-seed dispatcher probes on seed 1; every stage claim marked
  `runtime-probed` cites a stored output under `probes/`.
- This pass overwrites the earlier static-only baseline report files in this folder.
