# Movement-certificate farmer — agent-readiness v6 (current-source re-audit)

## Overall verdict: Partially functional

Movement logging, certificates, paging, standstill and all-outlet sale gates are live, and `get_chain_audit` now projects audit evidence. Current source still keeps two equal-valued movement caps (`MOVEMENT_RECORD_CAP` legacy vs `HERD_MOVEMENT_CAP` live) and has no public verification action that samples movement records rather than trusting stored flags. The prior "caller clear flags/certificateId ignored in two separate modules" concern is **resolved** — one exported ignore list and an explicit handler ignore of `certificateId` now converge. Source-only audit; no runtime success claimed.

- **Technical support:** Partially functional — the everyday movement log and sale legality work; verification sampling and cap single-sourcing are missing.
- **Economic viability:** Not verifiable — no authorized fixed-seed documented-move counterfactual; reference seeds 1–3 unprofitable (README.md:3, committed-artifact).

## Scope and run parameters

Persona: compliant mover logging arrivals/departures/pasture moves, issuing certificates before sales and respecting caps/standstills. Out of scope: disease response, breeding, feeding, price strategy, household/succession. Horizon 365 days. Probe seed would be `--seed 1`. **No probe run** — runtime behavior **not re-probed**.

## Method and evidence labels

Prompt, non-test `lat.md/` implementation-map docs, `README.md`/`CHANGELOG.md` and current `src/` registry, dispatcher, movements, cohorts, husbandry, reportable, sale-gate, followups, chain-audit, verification, observe and invariants symbols were read directly. Prior findings were historical leads. No `bun test`, check chain, CLI, provider or probe. Labels: **source-verified**, **committed-artifact**, **historical**; no **runtime-probed**.

## Severity counts (current open)

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 1 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Logging and certificates | Fully functional | [stage-2-logging-and-certificates.md](stage-2-logging-and-certificates.md) |
| 3 Arrival discipline | Fully functional | [stage-3-arrival-discipline.md](stage-3-arrival-discipline.md) |
| 4 Standstill and quarantine | Fully functional | [stage-4-standstill-and-quarantine.md](stage-4-standstill-and-quarantine.md) |
| 5 Verification | Partially functional | [stage-5-verification.md](stage-5-verification.md) |
| 6 Sale interplay | Fully functional | [stage-6-sale-interplay.md](stage-6-sale-interplay.md) |
| 7 Profit and repeatability | Not verifiable | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Top open issues

- **MV-01 (Medium):** two equal-valued caps — `MOVEMENT_RECORD_CAP=256` (`livestock-cohorts.ts:70`) has no caller, `HERD_MOVEMENT_CAP=256` (`livestock-movements.ts:25`) is live (source-verified).
- **MV-02 (Medium):** no public verification action samples movement records; `evaluateVerificationCheck` is only reached by scheduler work-order verification (source-verified).
- **MV-04 (Low):** no documented-move/legal-sale counterfactual (committed-artifact).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
