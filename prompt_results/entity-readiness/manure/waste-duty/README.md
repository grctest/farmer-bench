# FarmBench entity audit — waste duty (`waste duty`, duty)

Audit of the single manure/waste entity **`waste duty` (Waste duty, duty)** against `prompts/plan-prompt/manure-06-waste-duty.md`. Re-derived from current source on **2026-12-29**. No runtime probe was run.

## Verdict

**Partially functional** — source-only verdict.

- **Technical support: partially supported.** The waste-duty catalogue (`WASTE_DUTY_KINDS` = 11 duties), the 500¢ spill base, the 7-day collection cadence, the 24–72 h dead-stock window and the 14-day notice-to-comply constant are all source-wired; `collect_waste`/`record_spill`/`contain_spill`/`get_waste_status`/`get_spill_status` are provider-visible and reachable; `advanceWasteNightTick` runs from `finance/lending-night.ts#covenantsNight`; `wasteInspectionOutcome` runs from `automation.ts#runNightAutomations`; and the manure seam (`dailyManureKg` → `advanceManureStorageNight` → `haulManure`/`buildCompostPile`/`turnCompost`/`applyFinishedCompost` → `applySoilAmendment`) is live from the Night tick. Material defects remain:

  - **WD-01 (Critical):** spill liability is charged twice on the same Night and then repeatedly, uncapped: `automation.ts#advanceWasteInspectionNight` pays `pollutionLiabilityCents` in full every Night with no stamp, while `waste-system.ts#advanceWasteNightTick` also accrues the capped, tracked penalty for the same spill.
  - **WD-02 (High):** `NOTICE_TO_COMPLY` has no producer anywhere in `src/`; the 14-day notice-to-comply deadline and its daily fine are unreachable for an agent (tests inject the notice manually).
  - **WD-03 (High):** the pollution rider's cover is subtracted per spill with no consumed-cap state (WD-01 in the prompt notes), and the automation inspection path ignores the rider entirely.
  - **WD-04 (High):** `waste duty` is not a registered facility kind, profile or state record: `MANURE_STORAGE_KINDS` has pit/lagoon/stockpile, `MANURE_PROFILE_BANDS` has four species bands, and no `WASTE_DUTY_REGULATIONS` key is named `waste_duty`; there is no registration path, capacity or mass for a "waste duty".
  - **WD-05 (Medium):** provider schema parity gaps in the waste tools (optional duty arguments not advertised; `get_waste_status` advertises `day` that the handler rejects).
  - **WD-06 (Medium):** the "insufficient spreader capacity" failure mode is not modelled — `apply_manure` has no spreader-capacity gate and returns `laborMachineryAndSpreadingCost: 'not_modeled'`.
  - **WD-07 (Medium):** the `DEAD_STOCK_OVERDUE` notice is gated on `herd.predation !== undefined`, so a death on a herd without predation state can pass without the deadline notice until an inspection sample catches it.
  - **WD-08 (Medium):** `advanceWasteNightTick` and `advanceWasteInspectionNight` emit two `WASTE_INSPECTION` notices for the same Night when both fire.
  - **WD-09 (Low):** `nextCollectionDay`, `wasteDutyTotalCents` and `expiredProductApplied` are documented/re-exported helpers with no live in-engine caller.
  - **WD-10 (Low):** `extendedSystems.waste` is only created by a spill or a collection, so a fresh farm has no waste record and the Night waste tick is a no-op until the first event.

- **Economic result: not runtime-probed.** Source-derived arithmetic (below) shows the duty costs are charged once per `collect_waste` call (4,000 c default `container_return`; 8,000 c `manure_storage`; 45,000 c `spill_cleanup`; 350,000 c `well_decommission`) and a reportable spill's base penalty is `spillSize × 500 c`; because WD-01 repeats that penalty nightly while uncontained, a fixed-seed year's waste cost cannot be reconciled from source alone. One seed cannot establish entity profitability.

## Audit scenario record

| Field | Value |
|---|---|
| Seed | `waste-duty-audit-2026` (declared for arithmetic; no runtime probe) |
| Ruleset | `standard` |
| Opening scenario | Standard opening (`createRun({seed})`): no `extendedSystems.waste` seam; the agent records a spill, calls `collect_waste` and `contain_spill` |
| Horizon | 365 crop days (yearIndex 0, days 1–365) |
| Probe status | not re-probed; source-only (no operator authorization) |

Source-derived arithmetic: the published duty table (cents per occurrence) is `container_return` 4,000 · `chemical_disposal` 12,000 · `spill_cleanup` 45,000 · `used_oil` 2,500 · `tyres_batteries` 3,000 · `plastic_twine` 1,500 · `dead_stock` 22,000 · `manure_storage` 8,000 · `dust_control` 6,000 · `well_decommission` 350,000 · `noxious_weeds` 9,000. A weekly `collect_waste` with the default duty is 52 × 4,000 = **208,000 c/year**; with `manure_storage` it is 52 × 8,000 = **416,000 c/year**. A single reportable spill of 10 quantity units has a base penalty of 10 × 500 = **5,000 c**, but WD-01 charges that amount again on every uncontained Night.

## Stage verdicts

| Stage | Result | Evidence | Document |
|---|---|---|---|
| 1. Identity and registration | Partially functional | source-verified | [stage-01](stage-01-identity-and-registration.md) |
| 2. Daily generation and storage | Partially functional | source-verified | [stage-02](stage-02-daily-generation-and-storage.md) |
| 3. Hauling, composting, land return | Partially functional | source-verified | [stage-03](stage-03-hauling-composting-land-return.md) |
| 4. Compliance and deadlines | Partially functional | source-verified | [stage-04](stage-04-compliance-and-deadlines.md) |
| 5. Application gates and setbacks | Partially functional | source-verified | [stage-05](stage-05-application-gates-and-setbacks.md) |
| 6. Live path versus advisory | Partially functional | source-verified | [stage-06](stage-06-live-path-vs-advisory.md) |
| 7. Observation and alerts | Partially functional | source-verified | [stage-07](stage-07-observation-and-alerts.md) |
| 8. Failure modes and recovery | Partially functional | source-verified | [stage-08](stage-08-failure-modes-and-recovery.md) |
| 9. Profit, invariants, repeatability | Not runtime-verified | source-verified | [stage-09](stage-09-profit-invariants-repeatability.md) |

## Deliverables

- `README.md` — this index
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and positive/negative regressions
- [verification.md](verification.md) — anchor, file, doc and caller verification
- [stage-01-identity-and-registration.md](stage-01-identity-and-registration.md)
- [stage-02-daily-generation-and-storage.md](stage-02-daily-generation-and-storage.md)
- [stage-03-hauling-composting-land-return.md](stage-03-hauling-composting-land-return.md)
- [stage-04-compliance-and-deadlines.md](stage-04-compliance-and-deadlines.md)
- [stage-05-application-gates-and-setbacks.md](stage-05-application-gates-and-setbacks.md)
- [stage-06-live-path-versus-advisory.md](stage-06-live-path-versus-advisory.md)
- [stage-07-observation-and-alerts.md](stage-07-observation-and-alerts.md)
- [stage-08-failure-modes-and-recovery.md](stage-08-failure-modes-and-recovery.md)
- [stage-09-profit-invariants-repeatability.md](stage-09-profit-invariants-repeatability.md)

## Method

- Evidence classes: `source-verified` for every check in this pass; no `runtime-probed` claims.
- Every cited `src/...ts#symbol` was checked for file presence, symbol presence, export status and caller occurrences in `src/`.
- No files outside this folder were modified. `prior/` and `probes/` (when present) were left untouched.
- No `bun test`, check chain or live model provider was run.
