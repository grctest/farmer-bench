# Findings and fixes — barn / machine_shed

Ranking: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

All findings are **source-verified** from current `src/` (no runtime probe). Counts: Critical 0 · High 0 · Medium 2 · Low 1.

Stale prior-audit claims re-derived as **not current**: absent `FAILED_BARN_CAPACITY_LOSS_HEAD` claim (now `infrastructure-assets.ts:665` with live caller `housing.ts:326,332`); absent machinery storm/cold damage (now `applyMachineStormDamage`/`applyMachineColdExposure`).

---

## BS-01 (Medium) — Lay-up protection is a `laidUp` stamp, not a live shed-condition check

**Current:** `infrastructure-assets.ts#applyMachineStormDamage` (`:870+`) spares every machine with `laidUp === true`, and `machinery-system.ts#applyMachineColdExposure` (`:1647+`) also spares laid-up machines. `tools/registry/machinery-logistics.ts#lay_up_machine` validates a covered shed at lay-up time (`:1117+`), but no Night re-check clears protection if the shed later fails; `barnCapacityLossHead` (`infrastructure-assets.ts:675`) reads structure condition for housing only.

**Required / fix:** At Night resolve `laidUp` protection through the linked shed's current condition; on failure treat the machine as exposed and emit a specific protection-lost notice naming `repair_structure`.

- Positive regression: A shed failing to ≤`STRUCTURE_FAILED_CONDITION_PCT` removes lay-up protection and the next storm reduces machine condition.
- Negative regression: A sound shed keeps laid-up machines protected through a storm with no write-down.

## BS-03 (Medium) — Published resale anchor is not the cash realisation for the barn/shed

**Current:** Opening `resaleValueCents` is persisted verbatim (`scenario.ts:400`, invariant `:419-434`), but live cash quotes use `machinery.ts#realisticResaleValueCents` (`:477-491`) with `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` (`:1503`) plus hours/age via `transaction-friction.ts#appraisalResaleCents` (`:127-142`).

**Required / fix:** Publish book and cash bases separately; keep sale handlers on the engine value.

- Positive regression: A sale quote equals the haircut-adjusted engine value and NAV uses the book basis without a double haircut.
- Negative regression: No agent prices a disposal from the catalog anchor alone or applies the haircut twice.

## BS-02 (Low) — `repairStructureToolEntries` is a filter alias, not a separate registration

**Current:** `tools/registry/machinery-repair.ts:561` exports `repairStructureToolEntries = repairToolEntries.filter(name==='repair_structure')`; registration uses `repairToolEntries` (`machinery.ts:1628`) and the structure branch only mutates `state.structures` (`machinery-repair.ts:297-395`). Repair of a structure reaches the registered `repair_structure` entry.

**Required / fix:** Cite `machinery-repair.ts#repairToolEntries` → `repair_structure` in the tool map and state that the slice is documentation-only.

- Positive regression: One provider-visible repair tool restores a structure, posting cash once.
- Negative regression: No agent expects the slice to be a second registered tool or double-charges a repair.
