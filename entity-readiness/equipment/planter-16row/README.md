# Planter (16-row) — agent-readiness audit index

Scope: the single T2 implement `planter_16row` ("Planter (16-row)") and the systems that make it work. Read-only, source-first audit; no source, test, catalog, config, or `lat.md/` changes; no `bun test`, no full check chain, no live provider, no dispatcher probe.

## Persona and evidence posture

- Fixed persona inputs: seed **3** (the only profitable published reference seed), ruleset **`standard`**, opening **`CANONICAL_OPENING_ID`** (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), horizon **365 days / 1460 ticks** (`src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS`, `CHANGELOG.md:113` equivalent in `lat.md/agent-readiness.md#Strictly crops-only farmer`).
- Runtime is **not re-probed** (dispatcher probes not authorized). No claim of runtime success is made. All primary claims are **source-verified**; published baseline figures are **committed-artifact**; prior-audit IDs/seeds are **historical** only.
- Technical-support verdict and economic verdict are reported separately (see `findings-and-fixes.md` and `verification.md`).

## Verdict summary

- **Overall: Partially functional**
- **Technical support: Partially functional** — catalog identity, acquisition, wear, breakdown, repair, auction and plant→stand settlement are live; several advertised planter seams are notice-only or caller-controlled.
- **Economics: Not verifiable** from a source-only audit — no entity-specific fixed-seed run was performed; no reference margin is attributed to this implement.

Findings: **Critical 2 / High 3 / Medium 6 / Low 2** (13 total). See `findings-and-fixes.md`.

## Stage documents (§3 of the prompt)

| Stage | File | Bottom line |
|---|---|---|
| 1 Identity, catalog, acquisition | `stage-1-identity-acquisition.md` | Catalog/acquisition live; T2 qualification gate absent; lease never returns |
| 2 Work enabled & compatibility | `stage-2-work-compatibility.md` | hp/capability gate live at configure/activation with attachment; plant binding gap |
| 3 Best/worst field conditions | `stage-3-field-conditions.md` | Trafficability and weather wear live; soil readouts observable |
| 4 Settings & calibration | `stage-4-calibration.md` | 365-day/1 h stamp live; planter error is **notice-only**; no-kind +1 condition exploit |
| 5 Operation, capacity, refuel | `stage-5-capacity-refuel.md` | 9 ac/h and 12.2 m **unused**; rate is caller-controlled 6 m/6 kph |
| 6 Wear, service, breakdown | `stage-6-wear-breakdown.md` | Wear/breakdown/work-rate live; service due is opt-in at Night |
| 7 Repair and parts | `stage-7-repair.md` | Downtime/quote/parts/skill gates live; owner yard path unskilled |
| 8 Winter lay-up & cold start | `stage-8-layup-coldstart.md` | Lay-up live; cold exposure/start risk exclude the fuel-less implement |
| 9 Crop-enterprise interaction | `stage-9-plant-to-stand.md` | Stand/compaction live; calibration error and precision meter do not reach stands |
| 10 Resale, auction, NAV | `stage-10-resale-auction.md` | Resale/auction math and NAV live; lease disposal basis is zero |
| 11 Failure modes & recovery | `stage-11-failure-recovery.md` | Rejections specific; calibration notice lacks enabling tool |
| 12 Profit, invariants, repeatability | `stage-12-profit-invariants.md` | Invariants/tick live; entity profitability not verifiable |

## Other deliverables

- `findings-and-fixes.md` — ranked findings with exact file/symbol fixes and positive/negative regression scenarios.
- `verification.md` — gate-by-gate coverage, claim classification, and what was and was not verified.
