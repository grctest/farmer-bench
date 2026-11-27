# Beef cow-calf (`beef_cow_calf`) agentic-readiness audit

## Verdicts

| Dimension | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — acquisition, housing, ration, weather, health, gestation, chores, manure and the shared sale gate are wired to live state; weaning, grading and sire-genetics effects on the calf are not consequential as advertised, and one full-price calf-sale path bypasses weaning entirely. |
| Economic viability | **Not verifiable** — no fixed-seed public-dispatcher probe was authorized, and the source-verified bypass (`BC-01`) means an observed full-price calf sale would not prove a real grown-calf margin. |

Method: read-only, **source-first**. All non-test `lat.md/*.md`, root `README.md` and `CHANGELOG.md` were read for intent only. Findings were then derived from current `src/` and `catalog/data/` and only afterwards cross-checked against prior audit/report docs. No `bun test`, no check chain, no live model, and no fixed-seed dispatcher probe were run.

## Evidence labels (used throughout)

| Label | Meaning |
|---|---|
| `source-verified` | Derived by direct reading of current source/catalog files with exact symbols and line numbers. |
| `committed-artifact` | Dated prose/JSON in `lat.md/`, `CHANGELOG.md`, `docs/reference/**`; not proof of today's runtime. |
| `runtime-probed` | A fixed-seed dispatcher run. **None in this audit** — no operator authorization. |
| `historical` | Prior audit/report claims; used only to preserve IDs or suggest probes, never to establish status. |

## Scope and fixed persona (recorded, not executed)

- Entity: one herd, `beef_cow_calf` / "Beef cow-calf" (`catalog/data/animals/animals.json:41-57`).
- Fixed seed: **seed 3** (the only profitable published seed, `README.md:3`, `CHANGELOG.md:12`); **not re-probed**.
- Ruleset: `standard`; livestock detail: `herd` (default per `engine/run-config.ts` / `run-config#parseLivestockDetail`); opening: canonical standard opening; horizon: 365 days / 4 phases.
- Feedlot, dairy, crops, bees, orchard, family and processing plant are out of scope except as capacity inputs (hay, pasture, vet, buyer, manure outlet).

## Seven stage gates

Exposed · Reachable · Executed · Effective · Observable and recoverable · Settled and durable · Repeatable and economical. A helper, constant, state field or notice without a live caller is **not** an implemented loop.

## Severity counts

| Critical | High | Medium | Low |
|---:|---:|---:|---:|
| 1 | 3 | 7 | 2 |

## Top issues

| ID | Sev | One-line finding |
|---|---|---|
| BC-01 | Critical | `process_livestock product=beef-calf` mints a full 150000¢/head lot from any live beef head with no 180-day/87.5 kg wean gate — a day-7 calf sells at full weaned value. |
| BC-02 | High | `wean` accepts caller-supplied `daysSinceBirth`/`weightKg`, minting `weanedHead` premium and NAV from forged values. |
| BC-03 | High | Calf/cull grade is hardcoded `A`; EPDs are ledger-only and never shift birth weight, wean weight or grade. |
| BC-04 | High | `beef_cow_calf` is absent from `GROWTH_SPECIES`, so the live tick never grows `avgWeightKg`; the published 35/250/550/650 kg curve is advisory for this entity. |
| BC-05 | Medium | Catalog `feed` omits `mineral-mix`; `SPECIES_RATIONS` requires it, but ration completeness only runs when a caller set `feedLot.components`. |

## Stage documents

| Stage | Focus | Verdict |
|---|---|---|
| [stage-1-identity-acquisition.md](stage-1-identity-acquisition.md) | Catalog ID, 6–40 cap, 150000¢/head, cash/inventory | Partially functional |
| [stage-2-housing-siting.md](stage-2-housing-siting.md) | Pasture + hay barn, caps, rotation, THI before stocking | Partially functional |
| [stage-3-ration-nutrition.md](stage-3-ration-nutrition.md) | Hay + mineral-mix, 12 kg/50 L, switch shock, condition | Partially functional |
| [stage-4-weather-thermal.md](stage-4-weather-thermal.md) | THI, heat intake/fertility, drought, seasonality | Functional (technical) / economics unverified |
| [stage-5-health-biosecurity.md](stage-5-health-biosecurity.md) | Treatment/withdrawal, disease, dystocia, colostrum, vet | Partially functional |
| [stage-6-breeding-lifecycle.md](stage-6-breeding-lifecycle.md) | 450 d/BCS 2.5, 283 d gestation, sire EPDs, 343 d interval | Partially functional |
| [stage-7-daily-chores.md](stage-7-daily-chores.md) | Care ledger, routines, capacity, duplicate claims | Partially functional |
| [stage-8-products-grading.md](stage-8-products-grading.md) | Calf/cull/manure products, grade, sale gates | Not functional as advertised |
| [stage-9-wean-sell-cull.md](stage-9-wean-sell-cull.md) | Wean gate, price by grade, open-cow cull | Not functional |
| [stage-10-byproducts-manure.md](stage-10-byproducts-manure.md) | 25 kg/head/day, store, land apply, setback | Functional (technical) |
| [stage-11-death-disposal.md](stage-11-death-disposal.md) | Mortality, deadstock gate, disposal, indemnity | Partially functional |
| [stage-12-profit-invariants.md](stage-12-profit-invariants.md) | Ledger/NAV, year boundary, repeatability, guard paths | Not verifiable |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) — all 13 ranked findings, exact fixes, positive/negative regressions.
- [verification.md](verification.md) — what was read, what was traced, what was explicitly **not** probed, and gate-by-gate result summary.
