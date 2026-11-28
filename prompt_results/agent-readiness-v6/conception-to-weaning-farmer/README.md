# Agent readiness v6 — the conception-to-weaning farmer (prompt 90)

## Overall verdict

Partially functional.

### Technical support

Source-verified: breeding, timed-AI sync protocols, gestation/calving Night passes, dystocia assistance, colostrum/neonatal care, growth and sale-gate parity are live. Gaps: `mortalityCheck` is a compatibility stub with no caller; the parturition item is forecast-only even though its `dueDay`/`forecastOnly` are now published (C-02 partially closed); caller `gestationDays` is advertised but clamped to the species window; and stale scratch files remain in `src/farmbench/engine/` (C-04 partially closed). No runtime probe was run.

### Economic viability

Not established for this persona. The committed reference (`docs/reference/scripted-year-baseline.json`, README) reports seeds 1–3 unprofitable; no managed-versus-neglected reproduction persona A/B exists.

## Scope

Prompt 90 stages 1–7; scope limited to the conception-to-weaning chain. Index-based mate selection, embryo transfer, ration optimisation and price strategy are out of scope except where a reproductive decision changes them.

## Method and evidence labels

Source-first audit of the current tree. Prior agent-readiness, code-quality, sales and environmental audits were treated as leads only. Labels: **source-verified**, **committed-artifact**, **historical**. Nothing is labelled **runtime-probed**.

## Severity counts

| Severity | Open | Partially closed | Closed in source |
|---|---|---|---|
| Critical | 0 | 0 | 0 |
| High | 1 | 0 | 0 |
| Medium | 1 | 2 | 0 |
| Low | 0 | 1 | 0 |

## Stage documents

| Stage | File | Verdict | Top issue |
|---|---|---|---|
| 1 orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | C-01: live mortality is reserve/colostrum, not the stub. |
| 2 conception | [stage-2-conception.md](stage-2-conception.md) | Partially functional | C-03: caller gestationDays clamped to species window. |
| 3 gestation | [stage-3-gestation.md](stage-3-gestation.md) | Partially functional | C-02: parturition row forecast-only; dueDay now disclosed. |
| 4 calving | [stage-4-calving.md](stage-4-calving.md) | Partially functional | Dystocia/assist live; no new finding. |
| 5 neonatal | [stage-5-neonatal.md](stage-5-neonatal.md) | Partially functional | C-01: death path is dailyMortality/colostrumMortalityInputs. |
| 6 weaning and sale gates | [stage-6-weaning.md](stage-6-weaning.md) | Partially functional | Sale gate parity live; no new finding. |
| 7 profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable | No persona-pure fixed-seed A/B. |

## Top open issues

- C-01 (High): `mortalityCheck` is a compatibility stub, not the mortality engine
- C-02 (Medium, partially closed): timed-AI parturition rows are forecast-only; `daysBred` is the birth clock
- C-03 (Medium): caller `gestationDays` is published but clamped to the species window at breeding

## Now-fixed / resolved items

- **C-02 partially resolved in source:** `observe-views.ts:2136-2144` now publishes `calvingDue.dueDay` together with `forecastOnly: true`, so the forecast nature of the parturition row is disclosed to the agent. The birth clock remains `daysBred` via `advanceHerdGestation`; finding retained at reduced scope.
- **C-04 partially resolved in source:** `src/farmbench/engine/machine-capability.ts.rio-tmp` is gone; five scratch files remain (`agronomy.ts.new`, `enabling-tool-integrity.ts.wtmp`, `livestock-value.ts.liv-rio-tmp`, `machinery-system.ts.probe`, `soil.ts.liv-rio-tmp`), so the finding is retained at reduced scope.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
