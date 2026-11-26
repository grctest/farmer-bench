# FarmBench individual-entity audit — Corn (field)

This folder audits one narrow entity: the `corn` field crop (`Corn (field)`), across one
full 365-day season and a second season for continuity. It is a **source-first, read-only**
audit: no dispatcher probes, no `bun test`, no check chain, no live provider.

## Audit frame (recorded once, reused by every stage doc)

| Field | Value | Evidence class |
|---|---|---|
| Entity | `corn` (display name `Corn (field)`) | source-verified — `src/farmbench/catalog/data/crops/corn.json:2-3` |
| Seed | `3` (published profitable reference seed; seed 1 documented unprofitable) | committed-artifact — `README.md:3`; not re-probed |
| Ruleset | `standard` (default; `realism_v1` not exercised) | source-verified — `src/farmbench/engine/state/opening-scenarios.ts:23,29-31` |
| Opening scenario | `standard` / canonical `buildStartingState` opening | source-verified — `src/farmbench/engine/state/opening-scenarios.ts:23-32` |
| Horizon | 365 days (one crop year); 730 days for the stage-13 continuity check | source-verified — `src/farmbench/core/calendar.ts` day basis; `fork` horizon gating in `src/farmbench/runner/dispatcher.ts:1195-1214` |
| Runtime | **not re-probed** — dispatcher probes not authorized | declared, not an observation |

## Evidence-class legend

- **source-verified (S)** — read directly from current `src/` during this audit.
- **committed-artifact (CA)** — dated doc/catalog/reference file; evidence of intent or a past run, not proof that today's source behaves identically.
- **runtime-probed (R)** — a live dispatcher probe. **None in this audit.**
- **historical (H)** — prior audit text, used only to preserve finding IDs or suggest probes; never to establish current status.

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — the corn loop is wired end to end in source; localized unwired/advisory seams remain; no runtime probe performed. |
| Economic viability | **Not verifiable (source-only)** — the catalog/engine economics are real and catalog-backed, but source-derived wiring cannot prove a fixed-seed season is profitable; no runtime run was authorized. |

No source-verified Critical or High corn-scope defect was found (no core-loop blocker,
state corruption, harness crash or money mint). Findings: **2 Medium, 3 Low**.

## Documents

| File | Contents |
|---|---|
| `stage-01-identity-catalog-discovery.md` | Catalog ID, seed, hybrid/SKU/variety distinction, `ip_corn` identity gates |
| `stage-02-site-soil.md` | Best/worst ground, soil class, pH, trafficability, rotation memory, neighbours |
| `stage-03-nutrition.md` | N/P/K rates, uptake curve, export debit, N stress, lime, manure/IP stewardship |
| `stage-04-weather-climate.md` | GDD units, crusting, waterlogging, ET/Ky, heat, green snap, hail, frost, disease |
| `stage-05-management-practices.md` | Seedbed, planting, scouting/spray, label/PHI/REI, bee hazard, tillage, calibration |
| `stage-06-planting-calendar.md` | Window, optimum, soil-temp gate, deadline/void, crusting/replant economics |
| `stage-07-growth-monitoring.md` | Stand creation, stage advance, GDD, predicted flowering, observations |
| `stage-08-harvest-timing.md` | Field moisture, drydown, early/late penalties, harvest-window visibility |
| `stage-09-harvest-execution-grading.md` | Header/combine gate, settings loss, integer lots, severe-moisture gate, rollback |
| `stage-10-sale-economics-grades.md` | Grade table, settled price, every outlet, caller-price defence, standing |
| `stage-11-storage-spoilage-price.md` | Drying, bin prep, wet holding, Night shrink, mycotoxin, grade-to-price |
| `stage-12-unsellable-failed-output.md` | Rejection, sample grade, contract fallback, traceability, no cash mint |
| `stage-13-profit-invariants-repeatability.md` | Cost reconciliation, NAV, invariants, continuous-corn continuity, guards |
| `findings-and-fixes.md` | Ranked findings with exact fix and positive/negative regression scenarios |
| `verification.md` | What was actually checked, what was not, and reproducibility limits |

## Reading rule

A helper, constant, state field or notice with no live caller is **not** an implemented loop.
Each stage doc separates live callers from unwired seams and tags every material claim with
an evidence class. Runtime success is never inferred from source-only wiring.
