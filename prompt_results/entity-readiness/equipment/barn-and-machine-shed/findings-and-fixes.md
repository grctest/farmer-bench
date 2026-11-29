# Findings and fixes — Barn / machine shed (re-audit)

Fixed persona for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed dispatcher probe, no `bun test`, no full check chain and no live model provider were used. No seed-1 or scripted-reference profitability is used as evidence.

**Evidence classes.** **source-verified** = read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived** = deterministic arithmetic over current source literals (proves impossibility, never runtime success). **committed-artifact** = dated repo artifact, not proof of today's behaviour. **runtime-probed** = executed by this auditor — **none in this audit** (no dispatcher run was authorized). **historical** = stale prior-audit content, replaced here after re-verification.

Severity: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead or materially misleading; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

## Ranked findings (3) — active counts: Critical 0 · High 0 · Medium 2 · Low 1

#### BS-01 — Storm path spares any `laidUp` stamp without re-checking the shed's condition [Medium]

Evidence class: source-verified. `engine/infrastructure-assets.ts#applyMachineStormDamage:1124-1159` returns a machine unchanged whenever `machine.laidUp === true` (`:1144`), regardless of whether its `layUpStructureId` shed still stands. The cold path uses `machinery-system.ts#layUpCoverActive:1549-1558`, which checks `shed.condition > STRUCTURE_FAILED_CONDITION_PCT`; no protection-lost notice was found in `observe-alerts.ts`..

**Fix:** Have `applyMachineStormDamage` resolve lay-up protection through the linked shed's current condition (share the cold-path predicate); on failure treat the machine as exposed and emit a specific notice naming `repair_structure`.

**Positive regression:** A shed failing to ≤`STRUCTURE_FAILED_CONDITION_PCT` removes lay-up protection and the next storm reduces machine condition.

**Negative regression:** A sound shed keeps laid-up machines protected through a storm with no write-down.

#### BS-03 — Published resale anchors are not the cash realisation [Medium]

Evidence class: source-verified. The 2,500,000¢ / 2,000,000¢ opening resales are persisted book anchors (`engine/scenario.ts#STRUCTURES:85-101`); live quotes use `engine/machinery.ts#realisticResaleValueCents:477-491` with `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` and hours/age via `transaction-friction.ts#appraisalResaleCents`..

**Fix:** Publish book and cash bases separately; keep sale handlers on the engine value.

**Positive regression:** A sale quote equals the haircut-adjusted engine value and NAV uses book basis once.

**Negative regression:** No anchor-only pricing or double haircut.

#### GB-01 — `repairStructureToolEntries` is a filter alias, not a separate registration [Low]

Evidence class: source-verified. `tools/registry/machinery-repair.ts:572` is `repairToolEntries.filter(name === 'repair_structure')`; registration uses `repairToolEntries` (`tools/registry/machinery.ts:1547`). The structure branch mutates `state.structures` (`machinery-repair.ts:297-395`)..

**Fix:** Cite `machinery-repair.ts#repairToolEntries` → `repair_structure` in the tool map; label the slice documentation-only.

**Positive regression:** One provider-visible repair tool restores a failed bin/silo.

**Negative regression:** No agent expects the slice to be a second registration or double-charges a repair.


## Now-fixed items (claim re-verified as resolved)

`FAILED_BARN_CAPACITY_LOSS_HEAD = 20` is live at `engine/infrastructure-assets.ts:913` with caller `tools/registry/housing.ts:326,332` — the stale 'dormant constant' claim is resolved. source-verified.

Machinery storm/cold damage has live callers (`engine/infrastructure-assets.ts#applyMachineStormDamage:1124`, `engine/machinery-system.ts#applyMachineColdExposure:1688`). source-verified.

Cold-path shed awareness is fixed: `machinery-system.ts#layUpCoverActive:1549` (used at `:1717`) re-checks the referenced shed's condition. The storm path remains open (BS-01). source-verified.

## Withdrawn / downgraded historical claims

- Stale 'dormant constant' and 'cold-path shed unaware' claims are withdrawn.

Every open finding above was re-derived from current source at re-audit time; no finding was carried over on prior-report authority alone.
