# Movement-certificate farmer — agent readiness v6 (source-first re-audit)

## Overall verdict: Partially functional

Movement logging, certificate issuance, arrival/reportable standstills and the authoritative sale gate are live; the cap rolls off old rows while retaining the earliest purchase and its certificate. Two gaps: the `MOVEMENT_RECORD_CAP` twin constant is legacy (only `HERD_MOVEMENT_CAP` has callers), and no public verification action samples movement records — chain-audit evidence is consumed by conduct/community scoring but `evaluateVerificationCheck` is only reached through work-order verification. Source-only audit; no runtime success claimed.

- **Technical support:** Partially functional — paperwork and legality are live; verification sampling is absent.
- **Economic viability:** Not verifiable — no authorized fixed-seed documented-move counterfactual; committed reference seeds 1–3 are unprofitable (committed-artifact).

## Scope and run parameters

Persona: compliant mover logging arrivals/departures/pasture moves, issuing certificates before sales and never tripping a standstill. Out of scope: disease response, breeding, feeding, price strategy, household/succession. Horizon 365 days. Any authorized probe would use `--seed 1`; **no probe was run** — runtime behavior **not re-probed**.

## Method and evidence labels

Prompt read in full; non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md` and current `src/` movement/reportable/sale-gate/observation/audit/verification/invariant code were traced. Prior audits were historical leads only. No `bun test`, check chain, CLI, provider or probe was run. Labels: **source-verified**, **committed-artifact**, **historical**. No **runtime-probed** claim.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 2 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Logging and certificates | Fully functional | [stage-2-logging-and-certificates.md](stage-2-logging-and-certificates.md) |
| 3 Arrival discipline | Fully functional | [stage-3-arrival-discipline.md](stage-3-arrival-discipline.md) |
| 4 Standstill and quarantine | Fully functional | [stage-4-standstill-and-quarantine.md](stage-4-standstill-and-quarantine.md) |
| 5 Verification | Partially functional | [stage-5-verification.md](stage-5-verification.md) |
| 6 Sale interplay | Fully functional | [stage-6-sale-interplay.md](stage-6-sale-interplay.md) |
| 7 Profit and repeatability | Not verifiable | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Top open issues

- **MV-01 (Medium):** `MOVEMENT_RECORD_CAP` (`livestock-cohorts.ts:70`) has no caller; the live cap is `HERD_MOVEMENT_CAP` (`livestock-movements.ts:25`).
- **MV-02 (Medium):** no public verification action samples movement records; `evaluateVerificationCheck`'s only caller is work-order verification.
- **MV-03 (Low):** caller certificate/clear flags are ignored by construction (confirmed safe) but duplicated in two modules; documentation risk.
- **MV-04 (Low):** no documented-move profitability counterfactual.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
