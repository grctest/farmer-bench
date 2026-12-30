# Consequence audit — irrigation and water equipment

Static, source-first audit of `prompts/consequences/equipment/11-irrigation-and-water-equipment.md`, re-derived from the current tree on 2026-12-28.

## Scope

- Irrigation pivot machine (`equipmentId: irrigation_pivot`; catalog T2 self-propelled, 12 L/h, 100 L tank, 28-day lead, 12,000,000c, `used_price_cents: null`, `lease_cents_per_month: null`; dynamic persisted `machineId` assigned by `buy_machine`; no pivot machine in the opening fleet).
- Farm water system structure (`structureId: water_system`; condition 70, capacity 1 farmstead, resale 500,000c at opening).
- Farm water system structure (`structureId: water_system`; condition 70, resale 500,000c at opening).
- Well and pump infrastructure kinds (`kind: well`, `kind: pump`; no opening infrastructure asset; operator-registered ids are dynamic).
- Coupling paths only: crop moisture/yield, livestock stock water, dairy production, energy/power, drought, infrastructure, ledger/NAV, sale/disposal, and year rollover.

The three layers are intentionally distinct: pivot is a `MachineState` (`equipmentId` vs generated `machineId`), `water_system` is a `StructureState`, and well/pump are `InfrastructureAssetState` records. They are not collapsed into one asset.

## Run identity (recorded, not re-probed)

| Field | Value |
|---|---|
| Audit date | 2026-12-28 |
| Default seed | `1` (repeat design: `2`, `3`) |
| Ruleset | `standard` |
| Opening scenario | canonical `standard` opening (`buildStartingState`) |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for carryover/replay assertions |
| Realism path | `realism_v1` for zone/grid-specific water drift; current opening already carries two realism strips |

No fixed-seed public-dispatcher probe was authorized or executed. No tests, lint, typecheck, `lat check`, full checks or live providers were run. Runtime behavior is therefore not re-probed; all behavioral claims below are source-derived unless marked `historical`.

Source caveat: current `src/farmbench/engine/run-config.ts#resolveRunConfig` resolves `rulesetId: realism_v1` and `livestock.detail: individual` internally, while the audit prompt specifies the target identity above (`standard` / `herd`). The identity is recorded as required; a future probe must explicitly establish the reachable selection rather than assume it.

## Evidence classes

- **source-verified** — read directly in current `src/farmbench/**`; includes exact symbols and caller chains.
- **committed-artifact** — JSON catalog or repository Markdown/CHANGELOG truth.
- **historical** — prior `prompt_results/` only; not current proof.
- **runtime-probed** — none in this pass.

## Verdict

**Overall: Partially functional (technical) / Not verifiable (runtime and economic).**

The design contains real typed seams, bounded constants, paid recovery actions, Night settlement, invariants and observations. However, the primary irrigation path on the canonical opening field is defective: every opening field has zones, and zoned D/E completion bypasses `applyIrrigateCompletion`, so a normal `irrigate_field` does not meter a water right, post pump electricity, clamp well capacity, apply stage/uniformity factors or apply retained/mm caps. That is a **critical technical failure** of the main water-right/energy chain. Several downstream gates are also only advisory or unreachable: the shared drought outlet gate is not enforced at sale/disposal, post-dispatch pump failure is notice-only, and the burst-spill containment helpers have no live caller.

- **Technical result:** Partially functional. Basic acquisition, inspection, winterisation, burst charging, stock-water notices, sensor drift and infrastructure replacement are present; the main zoned irrigation settlement path, drought outlet enforcement, pump-post-dispatch enforcement, water-system-to-herd sufficiency coupling and spill cleanup are not complete.
- **Economic result:** Not re-probed. Static ledger/NAV wiring is recorded, but no fixed-seed cash/NAV run was executed in this pass. Because zoned irrigation bypasses the `utilities`/cash posting and annual right usage, the economic result cannot be treated as validated.
- **Worst case / snowballing:** Repeated zoned irrigation orders can bypass annual-use and daily-well accounting (no `irrigationEvents` written), leaving the field water supply apparently unused while `zoneSoils` grows without a field-capacity clamp. Separately, a failed pump/water system can raise a stock-water notice while her existing water reserve still drives full `waterSufficiency` in production/mortality math.

## Evidence and file map

- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Key caveats

- The prior report was a placeholder anchor scan. Its sole finding (`STRUCTURES` unexported) is not a behavioral defect; see `findings-and-fixes.md` "Resolved since prior audit".
- The committed `structured` zone layout is unconditional in the opening (`src/farmbench/engine/scenario.ts#buildStartingState`), so “zoned path” is the normal standard path, not an opt-in realism-only corner.
- No source, tests, catalogs, configuration, `lat.md/`, README or other prompt folders were modified.

