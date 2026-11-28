# Stage 5 — Outcome

**Stage verdict: evidence gap.** **Evidence: committed-artifact / runtime-probed (blocked).**

Intent: `lat.md/validity.md#Validity#Exploits, metamorphic, and counterfactual`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1`; fixed seed 1.
- Observed ledger delta: none obtained (Bun unavailable; Node aborts on `bun:` imports). A non-proxy lens is registered (`runner/lifecycle-drivers-environmental.ts:1609-1626`, metric `nav`) but is absent from `docs/reference/scripted-year-baseline.json`'s 120 committed lens entries.
- Source symbols inspected: `engine/land-enterprises.ts:189-205,289-354,422-545`; `runner/lifecycle-drivers-environmental.ts:1609-1626`.

Real cash and NAV mutations are source-verified with a no-double-pay guard, but neither runtime-probed nor committed here (F-04); forged per-acre rates are ignored because payment derives from published bands.
