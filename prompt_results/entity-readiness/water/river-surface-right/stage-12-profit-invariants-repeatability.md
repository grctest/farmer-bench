# Stage 12 — Profit, invariants and repeatability

States source-derived season stack and what was not probed.

| Claim | Evidence | Class |
|---|---|---|
| Cost stack | right price formula (`water.ts:251-255`), surface energy `0.9 kWh/ML × 11¢` (`water.json:20-23`), frost 18,000¢, winterise 6,000¢, burst 65,000¢ | source-verified |
| Yield side | effective mm via stage/uniformity/setback/VRI → soil water → `soil.ts#waterStress` → yield; surface right cut off above severity 0.475 | source-verified |
| Repeatability | right expiry `year + max(1, years)`; drought/burst state persists across ticks | source-verified |
| Guard paths | stages 3/7/8 tables | source-verified |
| Fixed-seed 365-day reconciliation | **not performed** — no dispatcher authorized; economics **not verifiable** | not verified |

**Trace (source-only):** buy right → irrigate events → frost/winterisation/burst → ledger → NAV. Technical support partial (RS-01/02); source arithmetic cannot prove a fixed-seed season succeeds.
**Verdict:** NOT VERIFIABLE.
