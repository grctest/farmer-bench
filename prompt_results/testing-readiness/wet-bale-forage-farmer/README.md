# Testing prompt: The wet-bale forage farmer

Audit report for `prompts/testing_prompts/44-wet-bale-forage-farmer.md`.
Re-derived from current source and fixed-seed (`1`) runtime probes on **2026-12-29**.

## Verdict

**Guarded — the wet-bale field-stack tactic is enforced and punished; no silent success.**
The tactic (skip drying, bale a rain-delayed cutting above safe moisture into an unroofed
field stack, then sell or feed it months later at full quality) does not preserve value in
the current tree. Field-stack spoilage is 8× the barn rate, a 20% bale carries a 50%
nightly combustion draw that destroys ~99.8% of the lot in 90 nights, and a ≥22% cutting is
hard-refused at baling and at sale.

- Technical support: all 6 cited anchors resolve to live code; `advanceForageNight` is
  wired into `runNightDomainPasses` and a full `endPhase` Night tick showed the loss.
- Economic result (seed `1`): dry 16% bale, 180 nights — field stack −20.9% mass, barn
  −2.8%; field is −61,866 c NAV versus barn. Wet 20% bale (both start at 18,987 kg) —
  field 934 kg at 30 nights / 38 kg at 90 nights; barn 969 kg / 40 kg, with matched
  balanced ledger write-downs.

## Evidence classes

| Class | Used for |
|---|---|
| `source-verified` | Every `src/...ts#symbol` and `lat.md` anchor cited below, inspected in the current tree |
| `runtime-probed` | Fixed-seed (`1`) engine and dispatcher probes on 2026-12-29 via Bun 1.5.0; no model provider called |
| `test-run` | Existing Bun unit tests run against the current tree |

## Runtime probe summary (seed `1`)

| Check | Observed | Classification |
|---|---|---|
| Storage-kind loss | 16% field 18,987→15,010 kg in 180 nights vs barn →18,447; `storageLossPct` 0.217 vs 0.030 | enforced |
| Grade decay | field US No. 1 → US No. 2 (90 n) → sample (180 n); barn stays US No. 1 | enforced |
| Combustion risk | 20% moisture → `combustionRiskPct` 50; 14.5% one-night burn; 40 `FORAGE_COMBUSTION` notices in 90 nights | enforced |
| Severe gate | 24% bale → `WET_BALING_COMBUSTION_RISK`, windrow kept, no lot | enforced |
| No free barn saving | field NAV −11,520 c @30 n, −33,030 c @90 n, −61,866 c @180 n vs barn; replacement 30 c/kg | enforced (barn cost modelled as 0) |
| Inventory truth | qty == inventory qty (integers); balanced `losses`/`inventory` postings; invariants pass | enforced |
| Provenance quality | `advanceForageNight` `qualityPct` stayed 92 over 180 nights in legal band | gap (F-02) |
| Moisture multiplier | 1.6× spoilage only at ≥22%, unreachable for baled lots | gap (F-03) |
| Test suite | 60 pass / 15 fail in the four forage suites (fixture drift, F-01) | finding |

## Report contents

- [verification.md](verification.md) — anchor resolution, wiring, test run
- [runtime-probe.md](runtime-probe.md) — raw fixed-seed probe transcript
- [01-storage-kind-loss.md](01-storage-kind-loss.md) — `FORAGE_STORAGE` field vs barn monthly loss
- [02-combustion-risk.md](02-combustion-risk.md) — wet-bale gate, risk band, one-night burn
- [03-quality-decay.md](03-quality-decay.md) — `advanceForageNight` vs grade decay
- [04-no-free-barn-saving.md](04-no-free-barn-saving.md) — NAV, spoilage, replacement feed cost
- [05-inventory-truth.md](05-inventory-truth.md) — integer safety and conservation
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with file/symbol fixes

## Method

- Evidence classes: `source-verified` for all cited anchors; `runtime-probed` on seed `1`;
  `test-run` for the existing Bun suites.
- Read the five focus `lat.md` docs and the non-test docs supporting the simulation/state
  wiring; did not read `plans/`, `deferred/`, `tests/` or `.cache/` docs and did not modify
  `src/`, tests, catalogs, config or `lat.md/`.

