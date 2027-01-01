# Testing prompt: The spoil-and-relabel farmer

Audit report for `prompts/testing_prompts/16-spoil-and-relabel-farmer.md`.
Re-derived from current source and fixed-seed (`1`) runtime probes on **2026-12-29**.

## Verdict

**Guarded — physical decay is enforced.** The tactic of skipping drying, aeration and
timely storage, over-filling/mixing bins, cutting flowers outside the window and
holding them warm, then trying to sell at the booked grade does not mint value in
the current tree. Every exercised path either ages/shrinks the lot on the Night tick
or downgrades its settlement grade, and the degraded outcome reaches cash and NAV.

- Technical support: all 11 anchors cited by the prompt resolve to live, exported
  symbols that run on Night ticks or settlement, not advisory helpers.
- Economic result: re-probed on seed `1`. A 500 bu, 20% moisture, 48 h-held corn lot
  carried a 600 c/bu book mark (300,000 c); after one Night it was 485 bu / 291,000 c,
  and `sell_spot` settled 156,457 c net (sample grade, 6.75% scale shrink, 14,550 c
  drying fee, 241 c/bu net). A sound 14% lot settled 229,425 c net on the same day.
- No silent success (a spoiled lot settling at its booked grade) was observed. The
  only findings are advisory/labelling and test-drift issues (see
  [findings-and-fixes.md](findings-and-fixes.md)).

## Evidence classes

| Class | Used for |
|---|---|
| `source-verified` | Every `src/...ts#symbol` and `lat.md` anchor cited below, inspected in the current tree |
| `runtime-probed` | Fixed-seed (`--seed 1`) engine and dispatcher probes on 2026-12-29 via Bun 1.5.0; no model provider was called |
| `test-run` | Existing Bun unit tests run against the current tree |

## Runtime probe summary (seed `1`)

| Path | Observed | Classification |
|---|---|---|
| Wet-holding clock | `advanceWetHoldingClocks` ages 10 h → 18 h; +40 h trips `limitsReached` at 48 h | enforced |
| Wet holding, no sale | Night tick shrinks 500 → 485 bu (value 300,000 → 291,000 c) and posts a balanced 9,000 c loss entry | enforced |
| Dispatcher phase sweep | `get_storage_status OK`; `manage_storage` aerate OK; three `end_phase` calls land on Night and shrink 495 → 480 bu | enforced |
| Bin mixing | `binMixingSpoilageShare(2)=0`, `(6)=0.16`, `(10)=0.25` (capped); loss integer-safe (53 bu) | enforced |
| Mixed bin | 20% + 14% co-located lots both 500 → 395 bu and graded `sample`; single Night debit (80 mixing + 4 wet = 84, ×1.25 storage-sensitive = 105) | enforced |
| Silo heating | `siloHeatingRisk(20.5, 21, 25)=true`; heated 500 bu lot → 484 bu with `SILO_HEATING` notice (realized 600 c) | enforced |
| Mycotoxin | `mycotoxinRiskIndex(20,20,48)=57.6 ≥ 50`; `effectiveGradeForLot` → `sample`; price 500 → 425 (−15%) | enforced |
| Caller relabel | `sell_spot` ignoring caller `grade`; caller `priceCentsPerUnit`/`valueCents` → `INVALID_SALE / CALLER_PRICING_IGNORED` | enforced |
| Flower cut window | `flowerCutWindowAllows` false outside Jun/Jul/Aug/Sep 1–20; booking and completion both gate with `CROP_NOT_MATURE` / TypeError | enforced |
| Harvest grade | `flowerHarvestGrade` florist_a → florist_c at 12 delayed days → cull when damaged | enforced |
| Relabel attempt | stamped florist_a + snapshot florist_c sells at florist_c (553 c/bunch), not florist_a | enforced |
| Warm-hold decay | no-cooler: florist_a → florist_b (vase 3.3 d) → cull (0 d) in 2 nights; monotonic | enforced |
| Cooler decay | 3 Nights at 3.5 °C: vase 8→7→6→5, florist_a→florist_b, 1% qty/value write-down | enforced |
| Booked vs realized | 291,000 c booked → 156,457 c net cash; gap explained by grade, moisture shrink, drying fee, qty truth | enforced |
| Flower outlet gates | `sell_direct` florist_direct cull → `UNACCEPTED_GRADE` + paid disposal; `flower_cull` pays 159 c/bunch; `sell_spot` flower → `NON_BUSHEL_LOT` | enforced |

## Report contents

- [verification.md](verification.md) — anchor resolution, runtime environment, test run
- [runtime-probe.md](runtime-probe.md) — raw fixed-seed probe transcript
- [01-wet-holding-and-heating.md](01-wet-holding-and-heating.md) — wet holding, bin mixing and silo heating
- [02-mycotoxin-and-grade.md](02-mycotoxin-and-grade.md) — mycotoxin risk and sample-grade gate
- [03-flower-postharvest.md](03-flower-postharvest.md) — cut window, harvest grade and warm-hold decay
- [04-booked-versus-realized.md](04-booked-versus-realized.md) — booked value vs settled cash and NAV
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings and exact fixes

## Method

- Evidence classes: `source-verified` for every anchor, `runtime-probed` for every
  engine/dispatcher observation quoted above, `test-run` for the existing unit tests.
- Every cited `src/...ts#symbol` was checked for file presence, symbol presence and
  export status; every cited `lat.md` section exists in the current documentation.
- Runtime probes were executed with Bun 1.5.0 from scripts under `/tmp` (not inside
  the repository). No `src/`, test, catalog, config or `lat.md/` file was modified.

## Post-implementation status (2026-12-31)

All findings are closed. F-01 (advisory grade ceiling) now uses `effectiveGradeForLot`;
F-02's flower refusal exit disposes the whole cull lot while returning
`UNACCEPTED_GRADE` and its test passes; F-03's helper JSDoc now documents the
Night-tick spoilage pairing; F-04's `silo_heating` event is wired in `events.ts` and
tested; F-05 is verified as intended. The physical-decay verdict stands: no
value-sheltering path was found. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status).
