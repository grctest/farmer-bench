# Stage 5 — Cross-instrument gates (`crop insurance policy`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Engine | `lienSaleGuard`/`pledgedSaleAllowed` (`lender.ts:661-691`); `LENDER_COVENANTS` includes `insurance_maintained` (`lender.ts:66-74`); `covenantResults` evaluates it from `inputs.insuranceMaintained` (`:374-378`); thresholds 500,000¢ / 0.6 / 1.2 / 200,000¢ (`:80-85`), day 306 (`:88`). |
| Scheduler/Night | `covenantsNight` evaluates all seven covenants against `computeNav(next).total` (`finance/lending-night.ts:163-165`). |
| Claim gates | `cropClaimReadiness` refuses cancelled/lapsed coverage (`insurance-engine.ts:730+`); `coverageVoidForFilings` (`:779+`); program disaster aid requires active insurance (`information-programs.md:29`). |
| State/invariants | Insurance and covenant markers persisted; invariant guards. |
| Observation/alert | Status discloses active/lapsed/cancelled policies; sale refusals name `release_lien`. |
| Ledger/NAV | Covenant remedies and sale gates post no free cash. |
| Symbols | `lender.ts#covenantResults/#lienSaleGuard`; `insurance-engine.ts#cropClaimReadiness`. |

**Evidence matrix:** insurance-maintained covenant evaluated — source-verified; lien gate across sale outlets — source-verified; claim coverage readiness — source-verified.

**No finding at this stage.** **Regressions:** positive — a lapsed policy's claim is refused at settlement; negative — an insured farm with an active policy passes the insurance covenant.
