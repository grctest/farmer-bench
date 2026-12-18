# Findings and fixes — combine-settings farmer

**Run record.** seed = not run (source-only; no dispatcher probe authorized) · rulesetId = `realism_v1` · opening scenario = `standard` · horizon = 365 days (1,460 ticks). All claims below are **source-verified** unless labelled **committed-artifact** or **historical**. No source, test, catalog, config or `lat.md/` file was modified.

## Severity ranking

| Id | Severity | Finding | Type |
| --- | --- | --- | --- |
| CSF-01 | **High** | Rock-trap engagement is read by harvest settlement but no tool, argument, catalog row or opening state can set it. | Advertised capability dead / hidden state |
| CSF-02 | **Medium** | Combine settings are penalty-only: no setting beats the no-settings default, loss has no crop/condition differential, and `groundSpeedKph` has no work-rate cost. | Materially misleading economics |
| CSF-03 | **Low** | A shadowed Night combine-loss copy uses fraction units and a different loss model from the live percent/cents authority, and is dead behind the single-writer stamp. | Helper/unit drift |

No Critical finding: no core-loop blocker, state corruption, harness crash or money-mint was found in the persona path. Caller-trusted economics are rejected at the boundary (`settledLotPriceCents`, `tool-validation.ts`), units/quantities are safe-integer checked (`harvestToInventory`), registrations are unique, and idempotency is held by order-id-keyed postings and the `combineLossApplied` stamp.

---

## CSF-01 — High — Rock trap unreachable; rock damage/downtime unavoidable

**Evidence (source-verified).**
- `src/farmbench/engine/crop-completion-harvest.ts#1072-1079`: `trapEngaged` resolves from `effectData.rockTrapEngaged ?? rockTrapEngaged ?? harvestMachine?.rockTrap?.engaged ?? false`.
- `src/farmbench/engine/harvest.ts#516-527`: `rockIngestionOutcome` returns `ROCK_INGESTION_DAMAGE_CENTS = 25_000` (#500) and `ROCK_INGESTION_DOWNTIME_DAYS = 2` (#503) whenever `rockPresent && !trapEngaged`.
- `src/farmbench/engine/crop-completion-harvest.ts#553-569` posts the `repairs`/`cash` pair; #1080-1088 calls `applyHarvestDowntime` (`harvest.ts#534-563`) setting `readyTick`, `outOfService`, `partsStatus: 'ordered'`, `workshopJobId: ROCK-*`.
- Exhaustive grep of `src/`: no assignment constructs `rockTrap` or sets `engaged`; only reads and `invariants-foundation.ts#279-380,879-880` shape checks. Recorded tool key lists for `harvest_field` and `configure_machine` do not contain `rockTrapEngaged`/`rockTrap`, and neither tool's schema lists them (`field-work.ts#656-679`, `machinery-configure.ts#552-642`).
- Opening fields get `stoneLoad` via `engine/scenario.ts#718` (`initialStoneLoadForTexture`); `rockPresent = field.stoneLoad > 0`, so stony fields always take the loss.
- Stone picking (`engine/crop-operations.ts#2045-2075`) reduces load by 1 and is the only reachable mitigation, but it is a field verb, not a machine-tuning lever. Only a unit-test fixture sets the field (`tests/unit/w2-harvest.test.ts#203`) — **committed-artifact**, not a live path. A UX spec records the same gap — **historical** corroboration.

**Impact.** The persona's "rock avoidance by machine tuning" is dead: an agent cannot engage a trap, so any stony-field harvest pays 25,000c plus two days of forced downtime regardless of how well it tunes. This is High (advertised capability dead / hidden state), not Critical, because stone picking still offers partial mitigation and the loss itself settles correctly.

**Exact fix.**
1. `src/farmbench/tools/registry/machinery-configure.ts` — add a `rock_trap` action in `configureMachineToolEntry` that validates a `rockTrapEngaged` boolean and writes `machine.rockTrap = { ...(machine.rockTrap ?? {}), engaged: true, ... }` through the same condition-safe machine write used for `combineSettings`; guard against grounded machines as at #103.
2. `src/farmbench/tools/registry/field-work.ts#654-679` — add `rockTrapEngaged` to the `harvest_field` `schemaWithExtraArgs` extras (and the snake alias `rock_trap_engaged`).
3. `src/farmbench/tools/registry-work-order-harvest.ts#56-165` — in `parseHarvestSettingFields`, accept `rockTrapEngaged` and include it in `HarvestSettingFields`/`effectData` (#499-505) so `crop-completion-harvest.ts#1074` can read it.
4. `src/farmbench/tools/registry/machinery.ts#700-769` — expose `rockTrap` in `get_machinery_status` so the agent can verify engagement before booking.
5. `src/farmbench/tools/input-schema-fallbacks.ts` — add `rockTrapEngaged`/`rock_trap_engaged` to `harvest_field` and `configure_machine` audited honoured keys so `validateToolArgs`/`handlerArgSurfaceFor` do not reject them. (The invariant shape check at `invariants-foundation.ts#279-380` already exists and needs no change.)

**Regression scenarios.**
- Positive: stony field (`stoneLoad ≥ 1`) + trap engaged via `configure_machine` → harvest posts no `Rock ingestion repair` cash entry, applies no downtime, and the combine remains bindable to a second order.
- Negative: stony field without trap → exactly one 25,000c `repairs`/`cash` posting, `readyTick` set ~2 days out, `outOfService: true`, and a re-bind attempt returns `MACHINE_OUT_OF_SERVICE`; a second completion of the same order id posts no second charge.

---

## CSF-02 — Medium — Combine settings are penalty-only; no tuning upside

**Evidence (source-verified).**
- `src/farmbench/engine/harvest.ts#363-405`: `rotorLoss`/`cracked` start at 0 and every term is a non-negative penalty; default (no settings) and any in-window tuning (concave 3–20, fan 600–1200, speed ≤7, rotor 600–1100, sieve 6–20) both yield `{rotorLossPct: 0, crackedGrainPct: 0, dockageCentsPerBu: 0}`.
- Loss takes no crop/condition input (`priceCentsPerBu` only converts dockage), so "tune per crop and condition" has no differential effect.
- `groundSpeedKph` appears only in settings parsing/loss/validation (`registry-work-order-harvest.ts#70-109`, `harvest.ts#360,425`, `machinery.ts#1727,1743`, `invariants-foundation.ts#354`); work rate/duration uses the separate `speedKmh` (`engine/physics.ts#11-76`, `registry-work-orders.ts#638,674`). No slow-speed time cost and no fast-speed throughput trade-off.
- Live consumption confirmed at `crop-completion-harvest.ts#1047-1071,1421-1469`; settings persisted at `machinery-configure.ts#552-642`.

**Impact.** The persona's entire advertised edge — tuning the iron to put every possible bushel in the tank — cannot raise bushels or value above the untuned baseline; it can only avoid self-inflicted losses. Materially misleading economics (Medium), not a mechanical failure.

**Exact fix.**
1. `src/farmbench/engine/harvest.ts#combineLossFromSettings` — introduce a bounded positive or trade-off basis relative to a published baseline (e.g. a small `yieldUpliftPct`/quality bonus for in-window concave/fan/rotor/sieve settings, or a crop/condition-sensitive loss curve), keeping all caps and safe-integer dockage.
2. Wire `groundSpeedKph` into the work-rate model: have the harvest duration path (`src/farmbench/engine/crop-operations.ts#machinePhysicsForOrder` / `src/farmbench/engine/physics.ts#fieldOperationHours`) consume the order's `groundSpeedKph` so slower speed extends hours/fuel/wear while reducing rotor loss, creating a real speed/throughput trade-off. Remove the now-inconsistent `speedKmh` override for harvest orders or document the mapping.
3. Update `COMBINE_SETTING_WINDOWS` (`machinery.ts#1703`) and `lat.md/crop-operations.md`/`lat.md/machinery-labor.md` to state the chosen trade-off (docs change is for the operator, not part of this audit's edits).

**Regression scenarios.**
- Positive: on a fixed field/seed, in-window tuned settings produce strictly more saleable bushels or higher `valueCents` than supplying no settings.
- Negative: out-of-window settings (e.g. concave 25 mm or speed 11 kph) still reduce quantity/dockage exactly as today, and slow speed still increases hours/fuel/wear; default settings remain valid and non-exploitable.

---

## CSF-03 — Low — Shadowed Night combine-loss copy: unit/model drift

**Evidence (source-verified).**
- `src/farmbench/engine/machinery-system.ts#1559-1582`: `rawLoss = combineRotorLossPct(settings)` (fraction 0..1), `dockPct = crackedGrainDockPct(settings)` (fraction 0..1), applied as `quantity × (1−lossPct)` and `value × (1−lossPct) × (1−dockPct)`.
- `src/farmbench/engine/machinery.ts#1724-1769`: `combineRotorLossPct` returns `(min(12, loss)/100)` — a fraction despite the `Pct` name; `crackedGrainDockPct` caps at 4 then divides by 100 — also a fraction, max 4 %.
- Live authority `src/farmbench/engine/harvest.ts#354-412`: `rotorLossPct` is 0–25 percent points, `crackedGrainPct` 0–0.5, `dockageCentsPerBu` in cents (price × cracked × 0.5) — up to ~25 % of price. Two divergent unit/model authorities coexist.
- The Night copy is currently dead: `crop-completion-harvest.ts#1433` and `crop-zones.ts#1408` stamp `combineLossApplied: true`, and `machinery-system.ts#1570` skips stamped lots (V32-02). So no live double count exists.

**Impact.** Low: localized helper/unit drift in a dead code path. It is a latent hazard — if any future lot reaches the Night pass unstamped, it would be haircut by a different, much smaller loss model.

**Exact fix.**
1. Delete the Night copy in `src/farmbench/engine/machinery-system.ts#1535-1596`, or make it call `combineLossFromSettings` (`harvest.ts#354`) with one canonical percent/cents unit and the same settings merge.
2. Alternatively, rename `combineRotorLossPct` → `combineRotorLossShare` and `crackedGrainDockPct` → `crackedGrainDockShare` in `machinery.ts#1724,1753` (and the import at `machinery-system.ts#43-44`) so names match units, and add a single conversion helper shared with the live path. Keep `hasCombineLossApplied` as the only guard.

**Regression scenarios.**
- Positive: a lot without the stamp that reaches the Night pass settles exactly once with the canonical percent-based loss (`combineLossFromSettings`) and emits one `COMBINE_SETTINGS_LOSS` notice.
- Negative: a stamped lot is never re-haircut by the Night pass, and no second `combineLossApplied` write occurs (V32-02 preserved).

---

## Resolved since prior audit (historical notes re-derived from current source)

The prompt's implementation notes designate V32-01/V32-02/V32-03 as resolved and C32-R1/C32-R2 as open. Each was re-derived from current source; none is reported as an open finding in this folder.

- **V32-01 — refuted (source-verified).** Combine settings are admitted by the exported schema and consumed at settlement. `registry/field-work.ts#654-679` uses `schemaWithExtraArgs('harvest_field', 'field_work', …)` with all five settings and aliases (closed schema, `schema-extras.ts#17-42`); `parseHarvestSettingFields` (`registry-work-order-harvest.ts#56-165`) maps them; `applyHarvestCompletion` consumes them (`crop-completion-harvest.ts#1047-1060`). No shadow registration. Not open.
- **V32-02 — verified (source-verified).** The `combineLossApplied` stamp prevents a Night double count: written at `crop-completion-harvest.ts#1433` and `crop-zones.ts#1408`, read by `hasCombineLossApplied` (`harvest.ts#42`) at `machinery-system.ts#1570`. Not open. (The dead copy's units are tracked separately as CSF-03.)
- **V32-03 — fixed (source-verified).** Incompatible headers are refused by default and priced only with `mismatchOverride`: `createHarvestWorkOrder` (`registry-work-order-harvest.ts#408-439`) returns `IMPLEMENT_INCOMPATIBLE` unless override; `effectData.headerMismatch` is stamped only when acknowledged (#503); `headerMismatchAtOrder` (#481-496) and `headerMismatchOutcome`/`harvestToInventory` (`harvest.ts#453-467,839-846,905-908`) price the acknowledged branch at settlement. Activation does not re-reject the mismatch (`machine-capability.ts#175-294`), so the priced branch is live. Not open.
- **C32-R1 — re-derived, retained as CSF-03 (Low).** The Night copy's percent/fraction mismatch is confirmed but dead behind the stamp.
- **C32-R2 — re-derived, retained as CSF-02 (Medium).** Penalty-only settings and absent speed/work-rate coupling are confirmed in current source.
