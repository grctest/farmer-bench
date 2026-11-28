# Stage 12 — Profit, invariants and repeatability

States source-derived season stack and what was not probed.

| Claim | Evidence | Class |
|---|---|---|
| Cost stack | right price formula (`water.ts:251-255`), energy `1.8 kWh/ML × 12¢` (`water.json:10-12`), frost 18,000¢, winterise 6,000¢, burst 65,000¢ (`water-rights.ts:645,659,962`) | source-verified |
| Yield side | effective mm via stage weight/uniformity/setback/VRI → soil water → `soil.ts#waterStress` → yield | source-verified |
| Repeatability | right expiry `year + max(1, years)`; drought/burst history and `crp`-style flags persist on state across ticks | source-verified |
| Guard paths | stages 3/7/8 tables | source-verified |
| Fixed-seed 365-day reconciliation | **not performed** — no dispatcher authorized; economics **not verifiable** | not verified |

**Trace (source-only):** buy right → irrigate events → frost/winterisation/burst → ledger → NAV. Technical support partial (WA-01/02); source-derived arithmetic cannot prove a fixed-seed season succeeds.
**Verdict:** NOT VERIFIABLE.
