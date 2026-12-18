# Audit: The movement-certificate farmer (agent-readiness v6 re-run)

Audit target: `prompts/scenario-prompts/74-movement-certificate-farmer.md`
Report folder: `prompt_results/agent-readiness-v6/movement-certificate-farmer/`
Date of audit: 2026-12-18
Mode: **source-first, source-only** (no tests, no live model, no dispatcher probe)

## Overall verdict

**Partially functional.**

- **Technical support:** the ordinary movement loop is live end-to-end — a public `manage_livestock action=movement` call mints a state-derived certificate, appends a bounded/paginated movement row, and the authoritative `livestockSaleGate` consumes that same state at every live-animal and product outlet with stable rejection codes and enabling hints. Two material gaps keep it short of fully functional: the movement permit enforces a narrower standstill set than the sale gate, and movement paperwork does not produce chain-audit evidence that any verification action samples.
- **Economic viability:** **not verifiable** in this audit. No runtime season was executed (fixed-seed dispatcher probe skipped per operator instruction), and generic reference profitability does not establish profitability for this narrow paperwork-only persona.

## Running configuration recorded for evidence (documented, not probed)

- Seed: none executed. No fixed-seed dispatcher probe was run; runtime behavior was **not re-probed**.
- Ruleset: `realism_v1` (`lat.md/livestock.md#Herds`, `src/farmbench/engine/run-config.ts#resolveRunConfig`).
- Livestock detail: `individual` (`resolveLivestockDetail`).
- Opening scenario: canonical working farm; livestock domain must be active (`hasDomain(state, 'livestock')`) for mutation tools.
- Horizon: 365 days, 4 phases/day, 1,460 ticks (`README.md`, `lat.md/simulation.md`).
- Design docs read: all non-test `lat.md/*.md` at paths named in the prompt, plus root `README.md` and `CHANGELOG.md`. Prior audit (`prompt_results/testing-readiness/unreported-movement-farmer/`) consulted **only as a historical lead** after current source findings were formed.

## Evidence-class legend

- **source-verified** — derived from current `src/farmbench` symbols in this audit.
- **committed-artifact** — dated file (manifest, changelog, lat.md doc); corroborating lead, not proof of current runtime.
- **runtime-probed** — none in this audit.
- **historical** — prior-audit finding used only as a lead.

## Documents

| File | Scope | Stage verdict |
|---|---|---|
| [01-orientation.md](01-orientation.md) | Stage 1 — Observation / orientation reads | Partially functional |
| [02-logging-and-certificates.md](02-logging-and-certificates.md) | Stage 2 — `movement` permit + movement record | Fully functional (with schema-discovery friction) |
| [03-arrival-discipline.md](03-arrival-discipline.md) | Stage 3 — buy, arrival standstill, early sale | Fully functional |
| [04-standstill-and-quarantine.md](04-standstill-and-quarantine.md) | Stage 4 — reportable disease, Night clock, recovery | Partially functional |
| [05-verification-stage.md](05-verification-stage.md) | Stage 5 — chain audit and verification | **Not functional** (audit/verification arm) |
| [06-sale-interplay.md](06-sale-interplay.md) | Stage 6 — all-outlet sale-gate parity | Fully functional |
| [07-profit-and-repeatability.md](07-profit-and-repeatability.md) | Stage 7 — 365-day repeatability and economics | Not verifiable (source-only) |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, exact fixes, regression scenarios, resolved-since-prior-audit | — |
| [verification.md](verification.md) | Evidence classes, what was/was not probed, claim register | — |

## Finding counts

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 2 | MV-F1, MV-F2 |
| Medium | 2 | MV-F3, MV-F4 |
| Low | 2 | MV-F5, MV-F6 |

Top findings: (1) movement permits omit the bought-in-quarantine / control-zone / material-vector gates that the sale gate enforces; (2) movement paperwork writes no chain-audit evidence and no public verification action samples `herd.movements`, so the advertised audit/credit arm is dead for this persona.
