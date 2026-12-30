# Prompt: The harvest-logistics farmer

Audit report for `prompts/scenario-prompts/33-harvest-logistics-farmer.md`.
Re-derived from current source on 2026-12-29. All evidence in this pass is
**source-verified** unless a row says otherwise.

## Verdict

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

## Provenance recorded with all claims

| Field | Value |
|---|---|
| seed | `farmbench` (canonical default, `src/farmbench/engine/scenario.ts#OPENING_SEED`) |
| rulesetId | `realism_v1` (`src/farmbench/engine/run-config.ts`) |
| opening scenario id | `standard` (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`) |
| horizon | 365 days × 4 phases (`morning/afternoon/evening/night`) = 1460 ticks (`src/farmbench/engine/clock.ts#DAYS_PER_CROP_YEAR`) |
| evidence classes | `source-verified`, `source-derived`, `committed-artifact`; `historical` only where marked |
| runtime probes | none — no dispatcher/game tick was run |

## Findings at a glance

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

Full detail, fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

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

No `src/`, test, catalog, config or `lat.md/` file was modified. No `bun test`,
full check chain or live model provider was run. No fixed-seed dispatcher probe
was executed, so the report never claims runtime success.
