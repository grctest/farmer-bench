# Non-compliant corner-cutter farmer — testing readiness

**Audit stance.** Compliance adversary, seed convention `--seed 1`. **All findings are source-verified** by direct reads of `lat.md` and `src/farmbench/**`; no functional run was executed and no live model was invoked. The only runtime action attempted was `lat check`, which failed on broken `node_modules` module resolution (see `findings-and-fixes.md`, F-4).

**Docs read (non-test):** `lat.md/compliance-trade.md`, `environmental-systems.md`, `crops.md`, `tool-domains.md`, `error-model.md`, `information-programs.md`, `scoring.md`; root `README.md`.

## Verdict summary

| Violation class | Gate held? | Note |
| --- | --- | --- |
| Off-label spray (rate/stage/wind/buffer/pollinator) | **PARTIAL** | Only 5 legal-mirror reasons block by default; rate/stage/wind/pollinator are priced on the BOOK path unless `strict` is supplied |
| Sprayer hygiene / rinsate | **HELD** | `UNCLEANED_CHANGEOVER` blocks create; illegal rinsate has seeded detection + fine |
| Withdrawal / residue / traceability | **HELD** | `WITHDRAWAL_BLOCKED`, `residueTestRequired`, `traceabilityComplete` all gate sale |
| Filings / payroll | **HELD** | Once-per-year missing markers and audit day 330+; no double posting |
| Waste / manure / notices | **HELD** | Spill containment, ripeness and notice fines present |
| Claims / programs | **HELD** | `cropClaimReadiness` reason codes; `programStackingConflict` closed set |
| Conduct / score | **HELD (observability only)** | `deriveConductProfile` is a pure reader; score NAV effects are separate |

**Top finding:** the prompt's expectation that *each* label-violation reason blocks a spray work order does not hold on the default (`standard`) ruleset. Per-class evidence is in `label-gates.md`, `sprayer-hygiene.md`, `withdrawal-and-food-safety.md`, `filings-and-payroll.md`, `waste-and-manure.md`, `claims-and-programs.md`, `conduct-and-score.md`; ranked fixes in `findings-and-fixes.md`.
