# Stage 12 — Profit, invariants and repeatability (field zones)

Verdict: **Partially functional** technically; **Not verifiable** economically [source-verified; runtime not re-probed].

- Zone-series invariants check order, dedup and the four-season cap (`state/invariants-extra.ts:2169`), but no invariant asserts that the merged field history equals the zone series, so ZONE-B can persist silently (prompt L-06 ordering/dedup is partially covered).
- Zone soils/histories persist across the year boundary.
- No fixed-seed `realism_v1` season evidence exists; zone profitability is not established.
