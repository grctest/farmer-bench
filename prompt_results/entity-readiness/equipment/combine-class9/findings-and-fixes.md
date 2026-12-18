# Findings and fixes — The combine (class 9) (`combine_class9`)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario. All findings below are **source-verified** against current code; none relies on a runtime probe.

| ID | Severity | Status | Title |
|---|---|---|---|
| C9-01 | Medium | Open | Used purchase mints NAV far below its 12,600,000¢ price |
| C9-TANK-OBS | Medium | Open | 420-bu grain-tank fill is not observable and no proactive full-tank alert is emitted |
| C9-CAL-SCOPE | Low | Open (machinery-wide; not applicable to `combine_class9`) | Calibration consequence covers twelve kinds only |

Resolved in current source (do not re-report as open): C9-03 / C9-COLD-CAP — see [verification.md#resolved-since-prior-audit](verification.md#resolved-since-prior-audit).

---

## C9-01 — Used purchase mints NAV far below its 12,600,000¢ price

**Severity:** Medium · **Status:** Open · **Stages:** 1, 10, 12

**Claim (source-verified).** `buy_machine` with `used: true` charges 12,600,000¢ but the minted machine's `resaleValueCents` (the NAV basis) is ~5,220,000¢. About 7,380,000¢ — roughly 59% of the price — vanishes from NAV at the instant of acquisition, with no ledger event explaining it. This is machinery-wide but lands directly on the class-9 used path the persona is told to consider.

**Evidence / arithmetic.**
- `src/farmbench/catalog/data/equipment.json`: `combine_class9.purchase_price_cents = 24000000`, `used_price_cents = 12600000`.
- `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (buy handler, lines ~1162–1196): `fullConditionBasisCents = used ? equipment.purchase_price_cents : costCents` (i.e. 24,000,000), `engineHours: 2000`, `condition: USED_MACHINE_CONDITION` (58), and `resaleValueCents: realisticResaleValueCents(...)`.
- `src/farmbench/engine/machinery.ts#realisticResaleValueCents` → `#resaleValueAtCondition` → `#appraisalResaleCents` (`src/farmbench/engine/transaction-friction.ts`): `appraisal = 24,000,000 × 0.58 = 13,920,000`; `wear = min(0.6, 2000/5000) = 0.4`; `age = floor(2000/1000)=2 → aging = 0.1`; `× (1 − 0.4 − 0.1) = 6,960,000`; `× (1 − 0.25 haircut) = 5,220,000`.
- Book/price divergence also noted in `lat.md/scoring.md#NAV and outcomes` ("machinery NAV versus its as-of sale quote" caveat).

**Fix (exact).** `src/farmbench/engine/machinery.ts#realisticResaleValueCents` together with the used-mint block of `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (lines 1162–1196). Stamp a used unit's `fullConditionValueCents` from the **used price normalized to condition** (so condition-applied value equals the price paid) and do not re-charge hours/age/haircut at the acquisition instant; let those depreciation helpers bite only on subsequent operation. Keep `realisticResaleValueCents` as the authority for later resale/auction quotes so no second haircut is introduced.

**Regression scenarios.**
- **Positive:** Buy a used `combine_class9` for 12,600,000¢; the minted `resaleValueCents` reconciles to the price paid on the published condition/hours basis, and an immediate `sell_machine` realizes a single, disclosed transaction loss (commission/transport only) — no unexplained ~59% NAV drop.
- **Negative:** A used purchase followed by immediate resale must never mint or destroy NAV; the opening NAV delta must equal `(sale net quote − price paid)` once, and caller-supplied price keys must remain ignored.

---

## C9-TANK-OBS — 420-bu grain-tank fill is not observable and no proactive full-tank alert is emitted

**Severity:** Medium · **Status:** Open · **Stages:** 2, 5, 11

**Claim (source-verified).** The combine's `grainTankBu`/`grainTankCapacityBu` are persisted and enforced at bind time (`machine-capability.ts` refuses a full tank with code `GRAIN_TANK_FULL` and `enablingTool: unload_grain`), but `get_machinery_status` does not publish either field, and `GRAIN_TANK_FULL` appears only in the enabling-tool map in `observe-alerts.ts` — no alert is emitted. The agent cannot see the 420-bu fill level before a work-order activation is rejected, so it cannot proactively plan the larger-tank buffering or unload timing the prompt requires.

**Evidence.**
- `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (`get_machinery_status`, machine rows lines ~691–822): no `grainTankBu`/`grainTankCapacityBu` key.
- `src/farmbench/engine/scheduler/machine-capability.ts` (lines ~323–333): full-tank gate with `grainTankBu`, `grainTankCapacityBu`, `GRAIN_TANK_FULL`, `enablingTool: 'unload_grain'`.
- `src/farmbench/engine/observe-alerts.ts` line 4462: `GRAIN_TANK_FULL: 'unload_grain'` — only a mapping entry, no emitter.
- Repo-wide grep of `grainTankBu` shows writers/readers in state, harvest completion, unload handler and capability gate, but no observation surface.

**Fix (exact).** Add `grainTankBu`, `grainTankCapacityBu` and a derived `grainTankPct` to the machine row in `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (`get_machinery_status`, near line 794 where `headerId` is published), and add a `GRAIN_TANK_FULL` / near-full alert emitter with `enablingTool: 'unload_grain'` in `src/farmbench/engine/observe-alerts.ts` so `buildObservation` discloses the gate before activation.

**Regression scenarios.**
- **Positive:** After a harvest that partially fills the 420-bu tank, `get_machinery_status` reports the exact fill and capacity and an alert names `unload_grain`; the agent unloads before the next bind.
- **Negative:** A full tank still refuses a new harvest bind non-destructively with `GRAIN_TANK_FULL` and a working `unload_grain` path — and an empty tank never produces a full-tank alert or minted grain.

---

## C9-CAL-SCOPE — Calibration consequence covers twelve kinds only

**Severity:** Low · **Status:** Open (machinery-wide; **not applicable to `combine_class9`**, which has an explicit `combine` kind and 365-day interval)

**Claim (source-verified).** `CALIBRATION_KINDS` enumerates twelve kinds; a machine matching none receives no overdue-calibration consequence. For the class-9 combine this is not a defect — `combine` is in the table with a 365-day interval — so the finding is retained only for continuity with the prior pack and does not affect this entity's verdict.

**Evidence.** `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` (lines 39–52, includes `'combine'`) and `#CALIBRATION_INTERVAL_DAYS` (line 81, `combine: 365`); `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` requires a catalog-applicable kind.

**Fix (exact).** `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`: either add an explicit `not_applicable` disclosure for catalog machines with no calibration routine, or map them to a neutral routine, so status can state "calibration does not apply" instead of silently omitting the consequence. No change is needed for `combine`.

**Regression scenarios.**
- **Positive:** Every catalog machine either maps to a calibration kind or its status explicitly says calibration does not apply; the class-9 combine's 365-day clock still clears the base rotor loss after `calibrate_equipment`.
- **Negative:** A paired implement's overdue calibration must change a persisted outcome, and an unpaired machine must not claim a calibration benefit it never had.

---

## Resolved since prior audit

See [verification.md#resolved-since-prior-audit](verification.md#resolved-since-prior-audit) for C9-03 (cold-exposure annual cap) and the other post-remediation items. Those are not re-reported as open here.

Back to the [pack index](README.md).
