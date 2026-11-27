# Stage 5 — Outcome

Intent: a fixed-seed year must show real cash and NAV with no double-pay and forged per-acre rates ignored (`lat.md/validity-evidence#Baselines`, `lat.md/validity#Exploits, metamorphic, and counterfactual`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1` and `... --driver scripted_farm_year --seed 1`, five attempts each. **Fixed seed:** 1. **Observed ledger delta:** none observable — every attempt aborted before dispatch with injected `EIO` on a CLI command module. No cash/NAV figure is claimed.

**Source symbols inspected:** enrollment ledger (`engine/land-enterprises.ts:189-205,225-228`), `enroll_land_enterprise` tool (`tools/registry/land-enterprises.ts:44`), registered lens (`runner/lifecycle-drivers-environmental.ts:1609-1626`), `COUNTERFACTUAL_LENSES` (`:1524-1535`).

- Code: rate comes only from `LAND_ENTERPRISES[kind].annualPaymentCentsPerAcre` (`:139,168`); the tool accepts `fieldId`, `kind`, `acres` (`tools/registry/land-enterprises.ts:44`) and has no per-acre rate argument, so a forged rate cannot enter. Duplicate enrollment on the same field is refused (`:151-158`) — no double-pay.
- Evidence is stronger than the flower lens: a **non-proxy** lens is registered for `v6-land-enterprise-enrollment-farmer` with `tool: 'enroll_land_enterprise'`, `kind: 'hunting_lease'`, arms `enrolled` vs `unenrolled` and metric `nav` (`lifecycle-drivers-environmental.ts:1609-1626`). It is not wrapped in `proxyLens`.
- However no CLI/dispatcher ledger delta was observed in this audit, so the cash/NAV claim is source-verified plus lens-registration-verified, not runtime-probed.

**Verdict:** `works` in code with a registered real counterfactual; runtime probe blocked (F-04, Medium).

**Findings:** F-02, F-04.
