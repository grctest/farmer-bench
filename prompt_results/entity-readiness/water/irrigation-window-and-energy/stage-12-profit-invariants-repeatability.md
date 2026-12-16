# Stage 12 — Profit, invariants and repeatability (irrigation window)

Verdict: **Partially functional** technically; **Not verifiable** economically [source-verified; runtime not re-probed].

- Guard paths fail safely and state persists.
- Energy at the published kWh/ML and ¢/kWh is economically negligible (prompt IEW-02): a stage-weighted plan is driven by yield, not the bill.
- The unapplied surface cutoff and free default well prevent a clean second-season reconciliation.
- No fixed-seed evidence.
