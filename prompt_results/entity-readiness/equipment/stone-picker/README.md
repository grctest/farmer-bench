# Stone picker (`stone_picker`) — FarmBench individual-entity audit

## Scope and persona

One implement only: the catalog `stone_picker` ("Stone picker"), T1, 2.4 m, 75 hp
required, sole capability `stone_pick`. Everything else (a compatible tractor, an
operator, fuel, a stone-class field, a potato crop, a buyer) is in scope only where
stone picking depends on it. No livestock, bees, orchard, greenhouse, processing,
home-life or other-machine audit is included.

Fixed audit frame (recorded, **not runtime-probed**):

| Parameter | Value |
|---|---|
| Seed | `7` (fixed; no dispatcher probe authorized) |
| Ruleset | `standard` (`resolveRunConfig` default, run-config.ts:251) |
| Difficulty / observability | `standard` / `full` (run-config.ts:260-268) |
| Opening scenario | shipped `buildStartingState` (scenario.ts:302), 10,000,000¢ opening cash (scenario.ts:38), 40-acre fields (scenario.ts:436), seeded field stone load via `initialStoneLoadForTexture` (scenario.ts:443) |
| Horizon | 365 days / 1460 quarter-day ticks; no phase step past terminal day |
| Runtime evidence | **not re-probed** — no `bun test`, no full check chain, no live provider, no dispatcher probe |

## Verdicts

| Result | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially supported** — identity, cash purchase, wear/repair, auction and stone removal are live code paths; rate derivation, implement binding, lay-up gating, lease expiry and service-by-distance are not. |
| Economic viability | **Not verifiable** for this machine from source-only evidence. The published whole-farm reference is profitable on seed 3 only and is not a stone-picker-specific result; no fixed-seed stone-picker season was run. |

## Findings by severity

Critical **0**, High **5**, Medium **5**, Low **2** (12 total). See
[findings-and-fixes.md](findings-and-fixes.md).

Top findings: `SP-01` (caller-controlled work rate; catalog 3 ac/h unused),
`SP-02` (picker/tractor binding not enforced), `SP-03` (lease never returns),
`SP-04` (lay-up has no work gate), `SP-05` (maintenance debit not 2% + 12000).

## Stage documents

One document per prompt §3 stage. Each contains an evidence matrix and the full
trace (public tool + schema, registration/availability, handler, engine mutation,
scheduler/Night caller, persisted state + invariants, observation/alert,
ledger/NAV settlement, exact source symbols, evidence class).

| Stage | Topic | Status | Doc |
|---|---|---|---|
| 1 | Identity, catalog and discovery | Fully functional (source-verified) | [stage-01-identity.md](stage-01-identity.md) |
| 2 | Acquisition: cash, lease, used | Partially functional | [stage-02-acquisition.md](stage-02-acquisition.md) |
| 3 | Work enabled and compatibility | Partially functional | [stage-03-work-compatibility.md](stage-03-work-compatibility.md) |
| 4 | Best and worst field conditions | Partially functional | [stage-04-field-conditions.md](stage-04-field-conditions.md) |
| 5 | Settings and calibration | Fully functional (no fake interval) | [stage-05-calibration.md](stage-05-calibration.md) |
| 6 | Operation, capacity, buffers, refuel | Partially functional | [stage-06-operation-fuel.md](stage-06-operation-fuel.md) |
| 7 | Wear, service and breakdown | Partially functional | [stage-07-wear-service.md](stage-07-wear-service.md) |
| 8 | Repair and parts | Fully functional (source-verified) | [stage-08-repair.md](stage-08-repair.md) |
| 9 | Winter lay-up and cold start | Partially functional | [stage-09-layup-cold.md](stage-09-layup-cold.md) |
| 10 | Crop and enterprise interaction | Partially functional | [stage-10-crop-interaction.md](stage-10-crop-interaction.md) |
| 11 | Resale, auction and NAV | Fully functional (source-verified) | [stage-11-resale-nav.md](stage-11-resale-nav.md) |
| 12 | Failure modes and recovery | Partially functional | [stage-12-failures.md](stage-12-failures.md) |
| 13 | Profit, invariants, repeatability | Not verifiable (source-only) | [stage-13-profit-repeatability.md](stage-13-profit-repeatability.md) |

## Evidence-class rules used

- **source-verified** — read directly from current `src/` in this audit.
- **committed-artifact** — a dated checked-in artifact (catalog JSON, reference baseline); dated evidence, not proof of today's runtime.
- **runtime-probed** — none in this audit (no dispatcher probe authorized).
- **historical** — prior audits / docs; used only as background, never as current status.

No claim of runtime success is made anywhere in this folder.
