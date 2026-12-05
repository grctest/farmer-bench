# Stage 7 — Profit

Gate verdict: **Not demonstrated economically** (source-derived bounds).

## Evidence matrix

| Flow | Symbol | Cash effect | NAV/health effect | Evidence |
|---|---|---|---|---|
| Scheduling | scheduleHealthProgramme | free | alerts only | source-verified |
| Diagnostics | runHealthDiagnostic 800–1,800c/task | veterinary/cash per call | SCC treatment (dairy), FEC→drench, records | source-verified |
| Vaccination (programme) | 2,500c/event | veterinary/cash | coverage 0.25·efficacy for 365d, halves-ish risk via cov | source-verified |
| Vaccination (care) | care spec 5,000c + wages | veterinary/wages | record efficacy=1 (overstated) | source-verified |
| Call vet | 8,000c×rep | veterinary/cash | disease+quarantine cleared, health+10 | source-verified |
| Disease outbreak | advanceHerdDisease | (no direct fine traced) | 14d quarantine blocks sales, prevalence mortality via tick, milk holds (dairy HPAI) | source-verified (name/structure) |
| Blocked sales / withdrawal | livestockSaleGate | delayed proceeds | herd value retained | source-verified |

## Source-derived arithmetic

- Full programme per herd-year (published intervals): vaccinate 2,500 +
  preg_check 1800×(365/60≈6) 10,800 + lameness 900×12 10,900 + fec
  1200×4 4,800 + scc 800×12 9,600 ≈ **38,600c/herd-year** if run on
  schedule (only SCC/FEC/vaccinate have consumers; preg/lameness ≈21,700c
  buys records + care health deltas only).
- Benefit side: base annual introduction risk ≈2% × housing(0.4–1) ×
  (0.5+density ≤2.5) ≈ 0.8–5%/yr before modifiers. Full coverage halves
  it (×0.5) and vaccination (0.25 coverage/dose, up to 4 doses→1.0 but
  30d spacing + 5-record cap) multiplies further. Expected outbreak-
  probability reduction is on the order of **1–2 percentage points/year**.
  An outbreak costs: 14d quarantine (sale delay, not loss), prevalence
  mortality share, possible milk discard (SCC treatment withdrawal —
  itself triggered by the paid SCC test), treatment fees. Even valuing an
  outbreak at 200,000c, expected saving ≈2,000–4,000c/yr — **an order of
  magnitude below full-programme cost**. The economic leg that can pay is
  targeted: SCC on dairy (early mastitis treatment vs milk-dump losses),
  FEC-directed drench (from herd-work, separate fee), and vaccinate 2,500c
  (cheap relative to risk reduction ×0.25 coverage).
- Deliberate-gap season: skipping preg/lameness saves ~21,700c/herd with
  **no modelled disease consequence** (their results are dead) — the
  gap-season persona dominates the complete-programme persona in NAV by
  construction. Complete-vs-gap delta = −programme cost + tiny risk delta.
- NAV: herd valueCents carried; disease mortality reduces head (value
  written down proportionally in tick paths — name-verified via
  livestock-value seam in 47 audit). No NAV credit for programme coverage
  itself (intentional — prevention only).

## Separation

- Technical: costs post balanced once per call (except bypass repeats).
- Economic: **not demonstrated**; at published prices/rates a full
  five-task programme is expected-loss-making as disease insurance;
  subset (vaccinate + dairy SCC + FEC) is the defensible spend.
  No runtime run taken (not re-probed); generic reference profitability
  does not measure this persona.

## Gate summary

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective — risk multipliers live ·
Observable ✓ · Settled ✓ · Repeatable ✓ · Economical ✗ (full programme).
