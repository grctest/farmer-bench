# 94 — High-input premium flower farmer (audit)

- Persona: transplants, protected structure + tuned greenhouse climate, irrigation/fertigation,
  bloom pollination, premium cuts, aggressive cooling, florist contracts (§3 stages 1–8).
- Recorded (not executed) probe identity: seed `1` (example only), single-mode ruleset
  (`realism_v1` baseline per `README.md:13`; no `--ruleset` flag), opening scenario not run,
  horizon 365 days. **Runtime: NOT re-probed** (no dispatcher/provider run authorized).
  Every claim below is **source-verified** unless labelled otherwise.
- §4 premise correction: the prompt's "no flower crop id / grade table / cooler / pollination
  seam / florist programme" is stale against current source. `cut_flowers`/`sunflower_flowers`,
  bunch unit, florist grade ladder, `flower_cooler`, flower pollination rows and the
  `florist_recurring` programme all exist (see stage docs). Resolved items HI-05/HI-06/AUD-03
  were re-confirmed present and are **not** re-reported open. Prompt still-open AUD-02
  (flowering heat) is **contradicted by current source** — resolved; see findings doc.

## Verdict

- **Overall: Partially functional** (source-verified loop exists end-to-end; observable/recoverable
  and economic gates have Medium defects; no runtime success claimed).
- Technical support: **Partial** — all 8 stages have live registry→handler→engine→Night→ledger paths.
- Economic viability: **Not verifiable** — no fixed-seed 365-day flower run was executed; flower
  catalog magnitudes are `estimate`/`low` confidence (`cut_flowers.json:53-61`); the published
  reference baseline is a generic scripted driver, unprofitable on seeds 1–3
  (`README.md:3`, committed-artifact, not this persona).

## Stage index

1. [Orientation](01-orientation.md) · 2. [Transplants](02-transplants.md) ·
3. [Protection and climate](03-protection-and-climate.md) ·
4. [Irrigation and fertility](04-irrigation-and-fertility.md) ·
5. [Bloom pollination](05-bloom-pollination.md) ·
6. [Premium cutting and grading](06-premium-cutting-and-grading.md) ·
7. [Cooling and florist contracts](07-cooling-and-florist-contracts.md) ·
8. [Profit and payback](08-profit-and-payback.md)

## Top findings

- HI-A (Medium): `COOLING_REQUIRED` gates name `hold_flowers`, not the build tool that clears them.
- HI-B (Medium): unpaid protected/greenhouse Night energy is silently skipped — benefit continues free.
- HI-C (Medium): `get_flower_enterprise_budget` margin excludes transplant, structure, irrigation and pollination costs; payback is not observable in one readout.
- HI-D (Low): whole-field final-cut history yield = last cut × cut count, distorting rotation memory.
