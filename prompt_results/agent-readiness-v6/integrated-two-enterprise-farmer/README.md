# 19 — Integrated two-enterprise farmer (cattle+crop; bee+crop variant traced)

- **Verdict: Partially functional**
- **Technical:** Partially supported (source-verified public paths exist end-to-end for both loops; duplication and mass-balance defects below prevent a Fully functional gate verdict)
- **Economic:** Not verifiable for this persona (runtime NOT re-probed; no persona run). Committed-artifact `README.md:3`: scripted reference seeds 1–3 are unprofitable (−23,045,970 / −27,508,202 / −16,597,981 cents) — that is a different driver, not proof either way for this persona.
- **Audit basis:** seed example `1` (label only, not run), single ruleset (`realism_v1` physics baseline, `README.md:13`), standard opening scenario, 365-day horizon (3 phases/day assumed from tick clock; not probed).
- **Evidence classes:** `source-verified` = symbol/caller read in current source; `committed-artifact` = README/CHANGELOG/lat.md committed text; `historical` = prior finding IDs in the prompt §Current notes, re-checked below; `runtime-probed` = **none** (operator constraint: no bash/tests/providers).
- **lat.md read:** direct files `crops.md`, `livestock.md`, `environmental-systems.md`, `tool-plumbing.md`, `tool-catalog.md`, `scheduler.md` (selective/full as noted in verification.md) + `README.md`, `CHANGELOG.md`. Prompt §1 names `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` — **no such direct files exist** (glob `lat.md/*readiness*` etc.: none) — recorded as F19-06 (Low).

## Stage index
| # | Stage | Gate verdict (source) |
|---|---|---|
| 01 | Orientation | Pass with friction |
| 02 | Shared input (forage→feed; bees→pollination) | Partial — defects F19-01/F19-03 |
| 03 | Partner work / shared capacity | Partial |
| 04 | Return flow (manure; honey) | Partial — defect F19-02 |
| 05 | Work-order interaction | Pass (source) |
| 06 | Sales | Pass (source) |
| 07 | Profit, invariants, repeatability | Partial — F19-04; economics unverified |

## Headline findings (see findings-and-fixes.md)
- **High F19-01** — `engine/agronomy.ts#createAgronomySystem` (+ harvest twin): farm-wide `effectiveHives(apiary)` credited to *every* flowering field; placement seam is not field-scoped for on-farm colonies.
- **High F19-02** — `engine/intercropping.ts#grazeCoverCrop`: soil N + herd `manureKg` computed from requested head-days, not from capped consumed biomass.
- **Medium F19-03** — `engine/crop-completion-harvest.ts`: pollination re-drawn on harvest-day weather and multiplied again on top of flowering-accumulated quality.
- **Medium F19-04** (historical F19-02, still open) — `engine/forage.ts#forageAlerts`/`forageBudgetClosure`: binds to *winter ration demand vs inventory and only if a budget record exists*, not to actual ration consumption.
- **Medium F19-05** — `tools/livestock/registry-livestock-bees-actions.ts#manageBeesPlace:100`: `placementConfigured=true` forever blocks re-placement.
- **Low F19-06** — prompt-named lat.md map files absent at `lat.md/` direct level.

All other named §4 symbols were grep-verified present with live callers (matrix per stage). No symbol was invented; missing symbols would have been findings.
