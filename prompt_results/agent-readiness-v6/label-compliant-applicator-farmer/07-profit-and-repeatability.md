# 84 / Stage 7 — Profit and repeatability

## Repeatability (source-level)

- Legal spray cycles repeat: completion stamps annual rates, REI (12h ≈
  2 ticks), and plant-back; the next legal pass is bookable once windows
  clear, with `DUPLICATE_SPRAY` preventing same-day product repeats
  (`field-work.ts:418-438`) but not rotation to another mode.
- Mode rotation: `productMode` + `withRecordedSprayMode` stamp the mode at
  booking; resistance accumulates per mode and blocks at ≥0.9
  (`field-work-resistance.ts:214-226`), so a second mode remains available
  — the rotation loop is closed source-wise.
- Rejected cycles are free and retryable: blocked creation returns original
  state (no chemical, no violation record — Stage 5), so rebooking after
  fixing wind/stage/buffers works without recovery tooling. Expired-stock
  and hygiene QUEUED paths name `order_input`/`manage_sprayer` enablers.
- Zoned repeatability: per-zone annual plots persist (`zoneSpray`), so a
  second zoned pass prices/blocks against zone history (creation leg).

## Does label discipline change outcomes?

Source-derived: yes, through four priced channels — (1) blocked illegal
passes avoid inventory spend entirely; (2) booked cuts carry violation
records (Night inspection consequence not traced — **partial**), drift
complaints hit neighbour standing (`recordDriftComplaint` family), and
stop-rule breaches post a rebook debit (`crop-operations.ts:1189-1210`);
(3) efficacy/resistance changes future weed/pest pressure and retreatment
need; (4) PHI-inside harvest downgrades the lot (priced dockage).
Because F1 lets a caller bypass (1) for PHI/REI/PLANT_BACK/BUFFER and F2
makes strict cuts block by default, the *marginal* value of the persona's
discipline vs a careless caller-forging agent is currently inverted on
those four cuts — the honest agent blocks itself, the forging agent sprays.

## Economic verdict: Not verifiable

No fixed-seed persona run exists in evidence. Chemical prices are catalog
(1,850–4,800c/L) and efficacy/yield effects are provisional magnitudes
(`ProtectionLabel` doc: "never a block" for the provisional table —
`application-constraints.ts:665-670`, now stale vs strict blocking).
Profitability of a label-clean program cannot be asserted source-only.

## Stage verdict: Not verifiable (runtime) / Partial (source)

Cycles and rotation repeat source-wise; the economic edge of honesty is
undermined by F1 and unproven by any run.
