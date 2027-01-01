# Prompt: The integrated two-enterprise farmer (cross-domain seams)

Fresh audit report for `prompts/scenario-prompts/19-integrated-two-enterprise-farmer.md`, written on **2026-12-28** from the current `src/` and `lat.md/` tree.

## Audit header

| Field | Value |
|---|---|
| Audit date | 2026-12-28 (UTC) |
| Seed | `1` |
| Ruleset | `realism_v1` (default standard difficulty, full observability, spatial `cellM: 1`, zones + grid enabled, chore reserve enabled; `weatherSeed: "1"`) |
| Opening scenario | Default seed-1 standard run: field `F-001` (40 ac, bare), flock `H-001` (60 layers), cash 10,000,000 c, no apiary, delivered 10-unit fleet |
| Primary persona loop | **Bees + crop pollination**: apiary `manage_bees` → canola pollination on `F-001` |
| Fixed seed / horizon | `--seed 1`, 365-day crop-year attempt horizon (`yearIndex 0`) |
| Evidence classes | `source-verified`, `committed-artifact`, `runtime-probed`, `historical` |
| Runtime scope | Minimal fixed-seed public-dispatcher probes only; **no full 365-day play-through** was run and no live model provider was used |

## Current status (post-remediation, 2026-12-31)

**Functional** — every open finding in scope is implemented and verified; no open item remains for this persona.

| ID | Severity | Status | Summary |
|---|---|---|---|
| F19-01 | — | Resolved (re-verified) | Harvest pollination settlement reads the persisted hive authority; hives raise the factor and root crops stay capped at 1. |
| F19-02 | Medium | Implemented and verified | Forage cover and winter budget demand now derive from the herd's persisted ration state (`storedForageRationKgPerHead`); pasture/complete-TMR herds make no claim and a feed reserve offsets the uncovered need. |
| F19-03 | High | Implemented and verified | The no-argument `plant_field` path pairs the owned planter with a capable power unit and activates the order; `activate_work_order` promotes a queued order instead of reporting `alreadyScheduled`. |
| F19-04 | Low | Implemented and verified | On-farm `effectiveHives` is scoped by persisted `apiarySeams[].fieldId` through `effectiveHivesForField`; a colony seamed to one field no longer credits another, while no-seam colonies keep the farm-wide fallback. |

The public crop path is runtime-probed through `plant_field` (active order with `row_crop_tractor_150` + `planter_8row`). Exact changes, tests, commands and probe evidence are recorded in [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31) and [verification.md](verification.md#post-remediation-verification-2026-12-31).

## Pre-remediation verdict snapshot (2026-12-28)

**Partially functional**

- **Technical support (primary bees + crop loop):** partial. Orientation, apiary establishment/placement, seed ordering, and the shared-input seam are runtime-probed through the public dispatcher. The documented no-argument planting path queues incorrectly and the queued order has no working `activate_work_order` recovery (F19-03), so the end-to-end crop path is not fully functional from the advertised surface. Flowering pollination settlement, harvest, honey harvest and sales were source-verified only; a full-season runtime play-through was not completed.
- **Economic result (primary loop):** not established. The probe observed the establishment cost (25,000 c) and canola seed cost (151,470 c) but never reached a settlement sale in the 365-day horizon; no profitability claim is made for seed 1 or for generic reference runs.
- **Alternate cattle + crop forage loop:** source-verified open issue F19-02 (forage head-day budget alerts still do not bind to actual herd consumption/ration state) remains Medium.

## Pre-remediation findings snapshot (2026-12-28)

| ID | Severity | Status | Summary |
|---|---|---|---|
| F19-01 | — | Resolved (re-verified) | Harvest pollination settlement now reads the shared pollination factor at the current owner. |
| F19-02 | Medium | Open | Forage head-day budget alerts do not bind to actual herd consumption/ration state. |
| F19-03 | High | Open | The no-argument plant path queues on `phase_capacity` without pairing the planter attachment, and `activate_work_order` reports an already-scheduled no-op for queued orders. |
| F19-04 | Low | Open | On-farm `effectiveHives` is farm-wide even when an apiary seam names a single field. |

Details, exact file/symbol fixes, and positive/negative regression scenarios are in [findings-and-fixes.md](findings-and-fixes.md).

## Pre-remediation evidence summary (2026-12-28)

Post-remediation checks are in [verification.md](verification.md#post-remediation-verification-2026-12-31).

| Check | Result |
|---|---|
| Prompt source anchors | 39/39 resolve in the current tree |
| Current-implementation-note symbols | 3/3 resolve (`driftExposureForPlacement`, `colonyWaterHaulCostCents`, `waterStressKyDiagnostics`) |
| Source files cited | 33/33 present |
| `lat.md` references | 20/20 present |
| Provider-visible tools | 533 total; primary seam tools present and available in evening |
| Runtime probes | 3 fixed-seed public-dispatcher probes (orientation, bees+crop seam, activation diagnostic) |
| `bun test` / full check chain / live provider | Not run (explicitly excluded by the prompt) |

## Report contents

- [verification.md](verification.md) — anchor verification, probe registry and evidence ledger
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fix locations and regression scenarios
- [01-orientation.md](01-orientation.md) — stage 1 orientation
- [02-shared-input.md](02-shared-input.md) — stage 2 shared input
- [03-partner-enterprise-work.md](03-partner-enterprise-work.md) — stage 3 partner work
- [04-return-flow.md](04-return-flow.md) — stage 4 return flow
- [05-work-order-interaction.md](05-work-order-interaction.md) — stage 5 work-order interaction
- [06-sales.md](06-sales.md) — stage 6 sales and settlement gates
- [07-profit-invariants-repeatability.md](07-profit-invariants-repeatability.md) — stage 7 profit, invariants, repeatability

## Probe artifacts

- [probes/probe-19-orientation.ts](probes/probe-19-orientation.ts) and `.seed1.log`
- [probes/probe-19-beecrop-loop.ts](probes/probe-19-beecrop-loop.ts) and `.seed1.log`
- [probes/probe-19-activation-diagnostic.ts](probes/probe-19-activation-diagnostic.ts) and `.seed1.log`
- [probes/probe-19-v6-remediation.ts](probes/probe-19-v6-remediation.ts) and `.seed1.log` (post-remediation, 2026-12-31)

Method: source-first re-derivation of the registry → dispatch → handler → engine → scheduler/Night → observation/ledger/scoring chain, plus minimal fixed-seed public-dispatcher probes. Prior reports were not used to establish current status; the prompt's post-remediation notes were re-checked against current source.
