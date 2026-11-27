# Agent readiness v6 — the conception-to-weaning farmer (prompt 90)

## Overall verdict

Partially functional.

### Technical support

Breeding, timed AI, gestation, calving, colostrum and a unified sale gate are live: `advanceReproductionNight` runs in the Night labour pass, `advanceHerdGestation` triggers birth from `BREEDING_WINDOWS`, `colostrumMortalityInputs` feeds Night mortality, and `livestockSaleGate` is shared by every outlet. But `mortalityCheck` is an explicitly superseded stub, `transferEmbryo` parturition rows are `forecastOnly`, and no public wean action exists. No runtime probe was run.

### Economic viability

Not established. No managed-versus-neglected reproduction A/B season is published; the committed reference is unprofitable on seeds 1–3.

## Scope

Prompt 90 stages 1–7; the full conception-to-weaning chain. Index mate selection, embryo transfer economics, ration optimisation and price strategy are out of scope except where a reproductive decision changes them.

## Method and evidence labels

Source-first audit of the current tree. Prior `agent-readiness*/`, `code-quality*/` and sales/environmental audits were treated as leads only. Labels: **source-verified** (traced in current source), **committed-artifact** (dated repository artifact), **historical** (prior report). Nothing is labelled **runtime-probed**; no test, check chain, script, probe or provider was run.

## Severity counts

| Severity | Open | Partially closed | Closed in source |
|---|---|---|---|
| Critical | 0 | 0 | 0 |
| High | 1 | 0 | 0 |
| Medium | 2 | 0 | 0 |
| Low | 1 | 0 | 0 |

## Stage documents

| Stage | File | Verdict | Top issue |
|---|---|---|---|
| 1 orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | See stage doc |
| 2 conception | [stage-2-conception.md](stage-2-conception.md) | Partially functional | C-02: parturition row is forecast-only; C-03: caller gestation input is clamped. |
| 3 gestation | [stage-3-gestation.md](stage-3-gestation.md) | Partially functional | C-02: scheduled item does not trigger birth. |
| 4 calving | [stage-4-calving.md](stage-4-calving.md) | Partially functional | See stage doc |
| 5 neonatal | [stage-5-neonatal.md](stage-5-neonatal.md) | Partially functional | C-01: `mortalityCheck` is a superseded stub. |
| 6 weaning and sale gates | [stage-6-weaning.md](stage-6-weaning.md) | Partially functional | See stage doc |
| 7 profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable | No finding ID: persona profitability unproven. |

## Top open issues

- C-01 (High): `mortalityCheck` is a compatibility stub, not the mortality engine
- C-02 (Medium): Timed-AI parturition rows are forecast-only; the real birth clock is `daysBred`
- C-03 (Medium): Caller `gestationDays` is published but clamped to the species window at breeding
- C-04 (Low): Repository contains stale duplicate engine files that could mislead a source audit

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

