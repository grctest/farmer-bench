# Prompt: The harvest-logistics farmer

Audit report for `prompts/scenario-prompts/33-harvest-logistics-farmer.md`.
Re-derived from current source on 2026-12-29. All evidence in this pass is
**source-verified** unless a row says otherwise.

## Verdict (post-remediation, 2026-12-31)

- **Overall: Fully functional — remediated.** All ten open findings (`HL-01`–`HL-10`)
  are implemented in source and covered by regression tests; the pre-remediation
  audit record is preserved below as a labelled snapshot.
- **Technical support: complete for the persona's levers.** Grain-cart starvation
  is priced at harvest settlement and recorded on the harvest summary (`HL-01`);
  straw fate drives residue, bale inventory and organic nutrient return (`HL-02`);
  the hand-harvest crew gate is enforced at order creation, activation and
  settlement (`HL-03`); custom crews are year-scoped and consumed (`HL-04`); a
  paid cut-flower crew replaces rather than doubles the cut labour charge
  (`HL-05`); cart capacity is state-derived and validated (`HL-06`); the
  contractor market publishes the rate it charges (`HL-07`); `manage_harvest`
  obeys the external-labor policy (`HL-08`); the caps are pruned at Night and
  recoverable (`HL-09`); and status/validation/hints are complete (`HL-10`).
- **Economic result: mechanism is live and directly tested.** The cart and straw
  decisions now change settled lot quantity, residue and nutrient return, and a
  custom crew spends cash to unlock a real hand-harvest gate. No fixed-seed
  365-day dispatcher probe was re-run (the prompt authorises targeted unit
  probes only), so a year-end profit figure is not claimed.

## Findings at a glance (post-remediation)

| ID | Severity | Status | Finding | Evidence |
|---|---|---|---|---|
| HL-01 | High | Implemented and verified | Grain-cart starvation priced at settlement; alert reads the same derived risk | `v6-harvest-logistics-farmer.test.ts` |
| HL-02 | High | Implemented and verified | Straw fate consumed for residue / nutrient / bale effects, then cleared | `v6-harvest-logistics-farmer.test.ts` |
| HL-03 | High | Implemented and verified | Crew gate enforced at order creation, activation and settlement | `v6-harvest-logistics-farmer.test.ts` |
| HL-04 | High | Implemented and verified | Crew bookings year-scoped and consumed by the harvest they cover | `v6-harvest-logistics-farmer.test.ts` |
| HL-05 | High | Implemented and verified | Paid cut-flower crew replaces the cut-labour settlement (no double charge) | `v6-harvest-logistics-farmer.test.ts`, `flower-cut-labour-gate.test.ts` |
| HL-06 | Medium | Implemented and verified | State-derived cart capacity, duplicate/live-order validation, `release_cart` | `v6-harvest-logistics-farmer.test.ts`, `w1-harvest-logistics.test.ts` |
| HL-07 | Medium | Implemented and verified | Market quote equals the charged contractor rate | `v6-harvest-logistics-farmer.test.ts` |
| HL-08 | Medium | Implemented and verified | `manage_harvest action=crew` obeys `externalLaborAllowed` | `v6-harvest-logistics-farmer.test.ts` |
| HL-09 | Medium | Implemented and verified | Night prune + `cancel_crew` recover the 8/12 caps | `v6-harvest-logistics-farmer.test.ts` |
| HL-10 | Low | Implemented and verified | Full alert objects in status, empty-id validation, `NOT_FOUND` hints, aligned enabling tool | `v6-harvest-logistics-farmer.test.ts`, `crops-pumpkin.test.ts` |

Full detail, fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

## Pre-remediation snapshot (2026-12-29, preserved)

> The tables below are the original audit record, kept verbatim for provenance.
> They describe the pre-remediation state; do not treat them as current status.

### Verdict (pre-remediation snapshot)

- **Overall: Partially functional**
- **Technical support: Partial.** Orientation reads work, and the regional
  `hire_contractor` path is a real (immediate and Night-settled) harvest
  operation. The persona's own coordination seams are not live: grain-cart
  starvation is alert-only (`HL-01`), straw fate is persisted but unconsumed
  (`HL-02`), and the custom-crew gate is incomplete and economically unsound
  (`HL-03`–`HL-05`).
- **Economic result: not demonstrated — no source path for the persona's
  coordination edge.** Cart and straw decisions change no yield, residue,
  nutrient, cost or NAV variable; a custom crew only spends cash and gates
  hand-harvest fields. No fixed-seed 365-day dispatcher probe was executed
  (not authorised), so persona profitability is unprobed.

### Findings at a glance (pre-remediation snapshot)

| ID | Severity | Status | Finding |
|---|---|---|---|
| HL-01 | High | Open (V33-01 still open) | Grain-cart starvation is alert-only; no scheduler/production caller |
| HL-02 | High | Open (V33-03 still open) | Straw fate is stored per field and never consumed (no residue/nutrient/erosion/NAV effect) |
| HL-03 | High | Open (residual after V33-02) | Hand-harvest crew gate is not enforced on the zoned harvest path or at `activate_work_order` |
| HL-04 | High | Open | Custom-crew bookings are not year-scoped and are never consumed; one paid crew gates unlimited fields and future seasons |
| HL-05 | High | Open | Cut-flower harvest pays twice for the same hand labour (mandatory crew booking + cut-labour settlement) |
| HL-06 | Medium | Open | Cart capacity is caller-authored; duplicate assignments and arbitrary order ids are accepted; no cap recovery |
| HL-07 | Medium | Open | `get_contractor_market` publishes a reputation/booking-adjusted rate that differs from the rate `hire_contractor` charges |
| HL-08 | Medium | Open | `manage_harvest action=crew` ignores `externalLaborAllowed` (which gates `hire_contractor`) |
| HL-09 | Medium | Open | Harvest-logistics records have hard caps (8 crews, 12 carts) and no expiry, prune or clearing action |
| HL-10 | Low | Open | Crew-overlap alert is unreachable through the tool; status returns alert ids only; empty ids accepted |

## Provenance recorded with all claims

| Field | Value |
|---|---|
| seed | `farmbench` (canonical default, `src/farmbench/engine/scenario.ts#OPENING_SEED`) |
| rulesetId | `realism_v1` (`src/farmbench/engine/run-config.ts`) |
| opening scenario id | `standard` (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`) |
| horizon | 365 days × 4 phases (`morning/afternoon/evening/night`) = 1460 ticks (`src/farmbench/engine/clock.ts#DAYS_PER_CROP_YEAR`) |
| evidence classes | `source-verified`, `source-derived`, `committed-artifact`; `historical` only where marked |
| runtime probes | none — no dispatcher/game tick was run |

## Report contents

- [README.md](README.md) — this index
- [01-orientation.md](01-orientation.md) — harvest readiness, capacity, contractor market, status reads
- [02-grain-carts.md](02-grain-carts.md) — `manage_harvest action=cart` and starvation
- [03-custom-crews.md](03-custom-crews.md) — `manage_harvest action=crew` and `hire_contractor`
- [04-standing-effects.md](04-standing-effects.md) — reputation and community standing
- [05-straw-fate.md](05-straw-fate.md) — `manage_harvest action=straw`
- [06-cost-settlement.md](06-cost-settlement.md) — ledger, fuel/wear, Night settlement, NAV
- [07-profit.md](07-profit.md) — year outcome, rewards/punishments, repeatability
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, fixes, regression scenarios
- [verification.md](verification.md) — anchor map, evidence matrix, method, limits

## Method and scope

Read all non-test Markdown under `lat.md/` (excluding `lat.md/tests/**` and
`lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Reality was then
re-derived from `src/` starting at `TOOL_REGISTRY`, following
`providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`,
`validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool` into each handler,
engine mutation, scheduler/Night caller, observation, ledger/NAV and invariant.

The original 2026-12-29 audit pass modified no source, test, catalog, config or
`lat.md/` file and ran no `bun test`, full check chain or live model provider.
The 2026-12-31 remediation pass modified the source, tests and the
`lat.md/crop-operations.md` harvest-logistics section listed in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31);
targeted `bun test` files, `biome check` and `lat check` were run and recorded in
[verification.md](verification.md). No fixed-seed 365-day dispatcher probe was
executed, so the report never claims a runtime 365-day profit figure.
