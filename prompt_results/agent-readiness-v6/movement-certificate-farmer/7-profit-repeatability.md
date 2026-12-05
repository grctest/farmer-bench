# 74 Stage 7 — Profit and repeatability

Verdict: **Not verifiable** (economics) and **blocked at the cap** (repeatability, source-derived).

| Claim | Evidence | Class |
|---|---|---|
| Multiple documented moves + legal sales in 365d | Each `action=movement` appends a row and mints a certificate usable by all outlets (stages 2/6); Night tick also appends birth/death movements (`livestock-tick.ts:1788,1807,1815` grep-verified callers of `appendHerdMovement`) | source-verified |
| Bounded history preserves needed certificate | **False as implemented:** only earliest purchase is preserved; transfer certificates roll off after 256 further rows (MV-05), and at 257 rows total the invariant throws (MV-01) — a long season with automatic birth/death rows can reach this without any agent error | source-derived arithmetic |
| Year-boundary persistence | Ordinals are `yearIndex*365+day` everywhere traced (arrival, certificate, standstill aging is day-count based); no year reset of movements/certificates found | source-verified |
| Profit | Movement posts no revenue/cost except evasion fine; enabled-sale economics are prompt 73's (no persona run probed) | not verifiable |

A compliant mover therefore works until its herd's movement ledger fills — after which the run faults at invariant validation (dispatcher handling of the throw not re-probed) rather than degrading to re-issuance.
