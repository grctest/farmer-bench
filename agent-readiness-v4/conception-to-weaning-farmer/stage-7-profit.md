# Stage 7 — Profit (conception to weaning, v4)

Whole-farm economics improved; calf-crop management still has no dedicated reward.

**Evidence.** `docs/reference/scripted-year-baseline.json`: seed 1 profit **−478,835c** (v3 recorded −5,408,000c for this scenario), seeds 2/3 +945,707c/+1,469,650c, floor enforced (CW-03 PARTIAL). `cullValueCents` and cull/process/sale cash paths remain live (FX-06 FIXED; v3 probe paid 216,970c for 2 head, not re-probed in v4).

**Still open.** No NAV bucket or ledger credit keys off conception odds, dystocia avoidance, colostrum coverage, neonatal survival or weaned head. `lat.md/validity-evidence.md` still defers a higher floor to external data. **Fix.** Land CW-02 (weaned-head product) first, then add a calf-crop revenue comparison; do not hard-code a premium.
