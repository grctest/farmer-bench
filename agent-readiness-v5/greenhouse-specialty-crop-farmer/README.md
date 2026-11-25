# Greenhouse / specialty crop farmer — agentic readiness audit (v5)

## Verdict

**Not fully functional.** The public protected-cultivation tools exist and direct sale can settle a graded lot, but the full requested 365-day loop is not agent-ready. The advertised protected-yield boost is clamped away, pumpkin has no harvest implement, three of four transplant crops cannot supply a full 40-acre field, and postharvest processing can corrupt state, crash the next Night, and price native units as kilograms. No protected-pure 365-day payback is demonstrated.

Open findings: **4 Critical, 6 High, 8 Medium, 2 Low**.

## Scope and method

- Scope: `prompts/07-greenhouse-specialty-crop-farmer.md` §3 stages 1–6. Livestock, apiary, broad-acre grain marketing, standalone processing factories, home life and succession are excluded except where they supply capital or inputs.
- Read all **61** non-test Markdown files directly under `lat.md/`, excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and `deferred/`, plus root `README.md`.
- Formed current-source findings before consulting `agent-readiness-v4/greenhouse-specialty-crop-farmer/`; v3 was then used only to re-status historical findings and identify already-committed probe evidence.
- Traced registry/schema/dispatcher routes, prerequisites and capacity, state mutations, Night settlement, observations, invariants, sale economics and 365-day feasibility.
- **No new execution:** no tests, Bun/CLI/scripts, runtime probes, shell commands or live providers. No `src/`, `tests/`, catalog, config or `lat.md/` file was modified.

## Evidence labels

- **Source-verified** — conclusion traced in current source; not independently executed.
- **Committed-artifact** — value read from an existing repository artifact; not recomputed here.
- **Historical runtime** — probe output recorded in v3/v4 prose; not evidence that current post-v4 source behaves identically.
- **Source-derived arithmetic** — manual calculation from current constants; not a seed-1 forecast or NAV result.

## Stage documents

| Document | Stage | Bottom line |
|---|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation | Tools and compact views exist, but field/observation reads omit protected details and there is no greenhouse climate history. |
| [stage-2-capital-and-setup.md](stage-2-capital-and-setup.md) | Capital/setup | Capital and NAV postings work; managed structures are double-billed, unpaid energy is free, and the yield multiplier is neutralized. |
| [stage-3-transplants.md](stage-3-transplants.md) | Transplants | Dates/expiry and bonus consumption work, but full-field cell scaling, queueing, double seed charge and batch identity are broken. |
| [stage-4-planting-and-tending.md](stage-4-planting-and-tending.md) | Planting/tending | Planting and label/REI routes exist; sticky cards do not drive spray decisions and beneficial suppression is crop-blind. |
| [stage-5-harvest-and-postharvest.md](stage-5-harvest-and-postharvest.md) | Harvest/postharvest | Root-crop lifters work, but pumpkin cannot harvest and postharvest has crash, identity and unit defects. |
| [stage-6-sale-and-profit.md](stage-6-sale-and-profit.md) | Sale/profit | Direct sale settles real cash; specialty graded-lot identity, channel capacity and protected-pure payback remain open. |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings | 20 open findings with exact source/symbol fixes and full G1–G18 re-status. |
| [verification.md](verification.md) | Verification | Source coverage, arithmetic, committed artifacts, historical evidence and explicit non-execution limits. |

## Highest-priority open issues

1. **V5-G01 Critical:** pumpkin is a supported transplant/direct crop but no catalog harvest implement covers it.
2. **V5-G02 Critical:** postharvest retains more than three processing-day keys, invalidating state and crashing the next Night.
3. **V5-G03 Critical:** repeated/partial processing duplicates lot IDs and permits repeat value creation.
4. **V5-G04 Critical:** postharvest capacity, labour, energy and trim use native `lb`/`cwt`/`t`/`bu` quantities as if they were kg.
5. **V5-G05/G06 High:** the protected yield multiplier is clamped away and covered footprint is not enforced; full-field transplants underpopulate potato, dry bean and sugar beet.

## Source-only limitations

Seed 1 was not run. Weather realization, actual maturity, disease, yield, cash, ledger, NAV and end-of-year bankruptcy therefore remain unobserved. Manual ceilings are not forecasts. The committed generic scripted baseline is not a protected-pure driver. Historical v3 probe outputs are reported only as historical runtime evidence.
