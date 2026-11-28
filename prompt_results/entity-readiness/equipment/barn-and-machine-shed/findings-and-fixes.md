# Findings and fixes — `barn` / `machine_shed`

Ranking: **Critical** = core-loop blocker / corruption / crash / mint; **High** = advertised capability dead or exploitable; **Medium** = partial mechanic, hidden state, friction; **Low** = localized drift.

All findings are **source-verified** from current `src/` (no runtime probe). Active counts: Critical 0 · High 0 · Medium 2 · Low 1.

## Resolved since the stale audit (do not re-report as open)
- `FAILED_BARN_CAPACITY_LOSS_HEAD = 20` is live at `infrastructure-assets.ts:665` with caller `registry/housing.ts:326,332` — the stale "dormant constant" claim is resolved.
- Machinery storm/cold damage now has live callers (`applyMachineStormDamage` in `infrastructure-assets.ts:870+`, `applyMachineColdExposure` in `machinery-system.ts:1688+`).
- **Cold-path shed awareness — FIXED.** `machinery-system.ts#layUpCoverActive:1548` (used at `:1717`) re-checks the referenced shed's condition before granting cold-protection. The stale "laidUp stamp never re-checked" claim is resolved for cold exposure only; the storm path remains open (BS-01).

---

## BS-01 (Medium, narrowed) — Storm path still spares any `laidUp` stamp without re-checking the shed
**Current:** `infrastructure-assets.ts#applyMachineStormDamage:870-905` returns a machine unchanged whenever `machine.laidUp === true` (`:894`), regardless of whether its `layUpStructureId` shed still stands. By contrast the cold path uses `layUpCoverActive` (`machinery-system.ts:1548,1717`) which checks `shed.condition > STRUCTURE_FAILED_CONDITION_PCT`. No protection-lost notice was found in `observe-alerts.ts`.
**Fix:** have `applyMachineStormDamage` resolve lay-up protection through the linked shed's current condition (share the cold-path predicate); on failure treat the machine as exposed and emit a specific notice naming `repair_structure`.
- Positive regression: a shed failing to ≤`STRUCTURE_FAILED_CONDITION_PCT` removes lay-up protection and the next storm reduces machine condition.
- Negative regression: a sound shed keeps laid-up machines protected through a storm with no write-down.

## BS-03 (Medium) — Published resale anchor is not the cash realisation
**Current:** 2500000¢ / 2000000¢ are persisted book anchors; live quotes use `machinery.ts#realisticResaleValueCents:477-491` with `USED_MACHINE_SALE_HAIRCUT_PCT=0.25` (`:1503`) and hours/age via `transaction-friction.ts#appraisalResaleCents`.
**Fix:** publish book and cash bases separately; keep sale handlers on the engine value.
- Positive regression: a sale quote equals the haircut-adjusted engine value and NAV uses book once.
- Negative regression: no anchor-only pricing or double haircut.

## BS-02 (Low) — `repairStructureToolEntries` is a filter alias
**Current:** `machinery-repair.ts:561` is `repairToolEntries.filter(name==='repair_structure')`; registration uses `repairToolEntries` (`tools/registry/machinery.ts:1640`). The structure branch mutates `state.structures` (`machinery-repair.ts:297-395`).
**Fix:** cite `machinery-repair.ts#repairToolEntries` → `repair_structure` in the tool map; label the slice documentation-only.
- Positive regression: one provider-visible repair tool restores a storm-broken barn/shed.
- Negative regression: no agent expects a second registered repair tool or double-charges a repair.
