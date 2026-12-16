# Stage 12 — Profit, invariants and repeatability (`crp_ready_strip_35`)

Verdict: **Partially functional** technically; **Not verifiable** economically [source-verified; runtime not re-probed].

- Invariants cover ids, lease installments, owned market value and leased-mortgage exclusion; no parcel↔field parity (LAND-D).
- CRP rent is paid by `crpRentalNight` with breach withholding/clawback; there is no CRP NAV bucket, so enrolled acre value is only the parcel's market value.
- No fixed-seed evidence; estimate/low provenance.
