# FarmBench audit: the sprayer-hygiene farmer

Persona: a chemical-handling steward whose whole edge is clean equipment and labelled
applications (register sprayers, clean changeovers, dispose rinsate lawfully, notify
pollinators, keep every application inside its label) over one 365-day season through the
public tool surface.

Evidence basis: seed: none drawn (source-only audit; no dispatcher probe authorized) · rulesetId: realism_v1 · opening scenario: standard · horizon: 365 days (1,460 ticks)

Where committed artifacts are cited: seeds {1,2,3} and lens seed 3 from
`docs/reference/scripted-year-baseline.json`, and the generated tool-schema shard
`docs/reference/tools/field-work-17.json`; those are dated artifacts, not proof of current
runtime behaviour.

## Verdicts

| Result | Verdict | Basis |
| --- | --- | --- |
| Overall | **Partially functional** | Source-verified: the hygiene tool, changeover gate, cleanout, rinsate, pollinator and storage seams are live and wired into settlement, but several advertised capabilities are dead or bypassable (see findings). |
| Technical support | **Partially functional** | Stages 1–4, 6 and 7 are partially functional; stage 5 is partially functional with major identity/validity gaps; stage 8 is unverified. |
| Economic viability | **Not established** | No 365-day persona run was authorized. Source evidence indicates hygiene participation is currently dominated by non-participation, and the committed reference attempts are unprofitable on all three seeds (committed-artifact). |

No runtime success is claimed. This audit ran no tests, no check chain and no model provider.

## Deliverables

| File | Section-3 stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | 1. Orientation |
| [stage-2-registration-and-loads.md](stage-2-registration-and-loads.md) | 2. Registration and loads |
| [stage-3-changeover.md](stage-3-changeover.md) | 3. Changeover |
| [stage-4-rinsate.md](stage-4-rinsate.md) | 4. Rinsate |
| [stage-5-pollinators-and-storage.md](stage-5-pollinators-and-storage.md) | 5. Pollinators and storage |
| [stage-6-label-gates.md](stage-6-label-gates.md) | 6. Label gates |
| [stage-7-standing.md](stage-7-standing.md) | 7. Standing |
| [stage-8-profit.md](stage-8-profit.md) | 8. Profit |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact fixes and regression scenarios |
| [verification.md](verification.md) | Method, evidence classes, what was and was not verified |

## Stage summary

| Stage | Verdict | Short reason |
| --- | --- | --- |
| 1 Orientation | Partially functional | `manage_sprayer status` works, but omits notice/storage detail; field status has REI but no PHI/plant-back; hygiene alerts carry no enabling tool. |
| 2 Registration and loads | Partially functional | Registration validates machine existence/delivery, but a second registration destroys persisted contamination and boom-spill state (Critical), and storage is not linked to inventory. |
| 3 Changeover | Partially functional | Booking-time gate and priced cleanout work; activation/resume never re-check; override is silent; rejected bookings leak violations. |
| 4 Rinsate | Partially functional | Legal default, unique ids and cash posting work; records are never rotated, the fine goes to `crop_protection` with no violation, and the illegal path is strictly dominated. |
| 5 Pollinators and storage | Partially functional (major gaps) | Apiary identity is invented, 30-day validity is year-scoped, records are capped forever, and storage expiry is truncated at the year end and never consumed. |
| 6 Label gates | Partially functional | Rate/stage/wind/PHI/REI/plant-back/resistance checks are implemented, but strict is the hidden default, the buffer requirement is caller-overridable, annual caps never reset, and sale/harvest parity fails (`RESIDUE_REFUSAL` unwired, elevator skips the hold gate). |
| 7 Standing | Partially functional | Drift → complaint → standing → terms and the Night inspection lottery are live; rejected spray bookings still record violations, and the boom-spill seam is dead. |
| 8 Profit | Not verifiable (technically partial) | No hygiene bucket in NAV/scoring; cleanout is economically dominated; no fixed-seed 365-day persona run was authorized. |

## Headline findings

- **SHF-01 (Critical)** `registerSprayer` rebuilds the hygiene seam from scratch and drops
  `contaminationByMachine` and `boomSpills` on every second registration.
- **SHF-02 (High)** An unregistered machine skips every hygiene gate, and hygiene earns no
  NAV, quality or scoring reward, so non-participation strictly dominates.
- **SHF-03 (High)** The changeover gate runs only at booking; activation/resume binds an
  incompatible machine, and omitting `machineId` at booking bypasses it entirely.
- **SHF-05 (High)** `sprayResidueRefusal`/`RESIDUE_REFUSAL` has no caller anywhere: severe
  residue never refuses a sale or harvest despite the documented claim.
- **SHF-07 (High)** Pollinator notices accept an invented `apiaryId` that no consumer ever
  reads; coverage is by field id only.
- **SHF-08 (High)** Stored pesticide is not linked to spray inventory: it is charged, never
  consumed, and only poisons efficacy by product id.
- **SHF-09 (High)** Pesticide expiry is truncated to the current crop year.
- **SHF-10 (High)** The label gate is strict by default while the tool description and the
  published `sprayLabelPolicy()` readout say standard; the two blocking taxonomies disagree.
- **SHF-12 (High)** `MACHINE_NOT_FOUND` is not a registered result code, so registering a
  mistyped machine id is classified as a `HARNESS_ERROR`.

See [findings-and-fixes.md](findings-and-fixes.md) for all findings, fixes and regression
scenarios.

## Scope

In scope: agentic farming operations and system functionality for the spray-hygiene tech
tree. Out of scope: the farmer's home life and succession planning; pest-threshold strategy,
beneficial insects, fertility and marketing except where a spray-hygiene decision directly
changes them.

No file under `src/`, `tests/`, the catalogs, configuration or `lat.md/` was modified. No
`plans/` or `deferred/` material was read.
