# 05 — Pathogen risk

Trace disposal method and hygiene factors into disease introduction, plus
deadstock sale rejection and recovery.

Evidence class: **source-verified**. Runtime not re-probed.

## Factors into disease introduction

| Factor | Symbol | Effect |
|---|---|---|
| Hygiene + carcasses + method | `src/farmbench/engine/predation.ts#predationIntroductionMultiplier` | `(1 + max(0,90-bedding)/300 + pests*0.01 + uncollected*0.02) * methodFactor`, rounded 3 dp; method factor 0.75 render / 0.85 compost / 1 bury; `uncollected` from `pairedDisposalClear` |
| Neighbour pressure | `src/farmbench/engine/livestock-disease.ts#neighbourIntroductionMultiplier` | bounded floor 1, cap 2; multiplied in `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Disease intro | `livestock-disease.ts#advanceHerdDisease` | `annualRisk = 0.02 * housingRisk * (0.5+density) * (1-vaccinationCoverage) * programmeMultiplier * max(1, introductionMultiplier)`; daily = `1-(1-annualRisk)^(1/365)`; hit stamps severity 0.3, 14 days, quarantine |
| Poultry HPAI | `POULTRY_HPAI_ANNUAL_RISK` | separate Night draw |
| Compounding outbreak | `DISPOSAL_COMPOUND_PATHOGEN = 'enteric'` | `advanceDisposalCompounding` stamps a 0.4 severity, 14-day, **non-quarantined** disease on the `disposal.avian` draw |

## The `max(1, …)` clamp

`advanceHerdDisease` clamps the whole multiplier with `Math.max(1, introductionMultiplier)`.
So a clean farm (multiplier = 1.0) with `method = render` computes 0.75 → clamped
to 1 → **no disease-risk reduction**. The method factor only lowers an already
elevated multiplier (e.g. dirty bedding 1.5 → 1.125).

`predationRisk`, by contrast, is **not** clamped: `risk * (1-reduction) * carcasses * attractant * hygiene`,
where `carcasses = DISPOSAL_METHODS[method].predationFactor` and the method can
be set for free with no carcass pending. So `manage_predation action=dispose
method=render` on an empty herd purchases a permanent 15% predation-risk
reduction and a conditional disease-risk reduction for 0 cents (F5).

## Deadstock sale gate and recovery

| Element | Symbol | Behaviour |
|---|---|---|
| Gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | if any `individuals[].status === 'dead'` (or `healthStatus === 'dead'`) and in the requested scope → `{allowed:false, code:'DEADSTOCK_NOT_SALEABLE', blockedIds}` |
| Refusal | `src/farmbench/tools/livestock/registry-livestock.ts#liveHeadSaleGateBlock` | returns `DEADSTOCK_NOT_SALEABLE` domain code, `enablingTool: 'husbandry_task action:dispose'` (`livestockSaleEnablingTool`) |
| Recovery (husbandry) | `src/farmbench/tools/registry/animal-care.ts` dispose branch | filters dead individuals out of the herd (`individuals.filter(a => a.status !== 'dead' && a.healthStatus !== 'dead')`) |
| Recovery (predation) | `src/farmbench/engine/predation.ts#chooseDisposalMethod` | **does not** filter individuals — the sale gate stays blocked (F4) |
| Death rows | `livestock-tick.ts#advanceHerdForTick` | appends a `death` movement; `advanceHerdDetail` marks individuals dead in `individual`/`cohort` detail |

`resolveLivestockDetail` defaults to `individual` for `realism_v1`, so the
`DEADSTOCK_NOT_SALEABLE` gate and dead rows are live in the audited scenario.

## Findings at this stage

- **F4 (High):** one of the two disposal paths does not clear the deadstock
  sale gate; the refusal names `husbandry_task` so an agent on the predation
  path will pay twice for one recovery.
- **F5 (Medium):** the standing disposal method modifies predation risk
  permanently and without a carcass; `chooseDisposalMethod` sets it for free.
- **F6 (Medium):** the observation's `disposed` flag and the sale gate read
  different authorities (`any dispose ≥ latest death` vs individual rows), and
  neither reads the paired truth used by compounding.
- **F11 (Low):** the `enteric` outbreak is stamped `quarantined: false`, so a
  compounded outbreak does not block movement/sale like a normal infection;
  this is a deliberate-looking design choice but undisclosed to the agent.

## Gate assessment

- Effective: **partial** — factors reach `advanceHerdDisease`, but the free
  setting and the un-coupled sale-gate recovery weaken the intended signal.
- Observable: **partial** — predation risk card reports `uncollectedCarcasses`
  and protection, but not the method factor.
- Recoverable: **partial** — a valid recovery exists (`husbandry_task`) but not
  on all routes.
