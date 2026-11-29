# Findings and fixes — Grain bin (hopper) / silo (re-audit)

Fixed persona for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed dispatcher probe, no `bun test`, no full check chain and no live model provider were used. No seed-1 or scripted-reference profitability is used as evidence.

**Evidence classes.** **source-verified** = read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived** = deterministic arithmetic over current source literals (proves impossibility, never runtime success). **committed-artifact** = dated repo artifact, not proof of today's behaviour. **runtime-probed** = executed by this auditor — **none in this audit** (no dispatcher run was authorized). **historical** = stale prior-audit content, replaced here after re-verification.

Severity: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead or materially misleading; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

## Ranked findings (3) — active counts: Critical 0 · High 0 · Medium 2 · Low 1

#### GB-02 — Silo-heating notice/debit uses a fixed 25 °C warm-grain assumption [Medium]

Evidence class: source-verified. `engine/storage-logistics.ts#siloHeatingRisk:603` takes a temperature argument, but the proposed-event predicate is `siloHeatingRiskLots(inventory, 25)` (`:633`, `:687`) and the live Night notice/debit uses `PROVISIONAL_WARM_GRAIN_TEMP_C` (`engine/market-system.ts:411-416`, notice at `:438-446`). A lot-level readout exists at `engine/drying.ts#grainStorageRiskReadout:920-976`..

**Fix:** Resolve the notice predicate through `grainStorageRiskReadout` so the alert and the Night heating debit (`market-system.ts:429`) share persisted lot temperature.

**Positive regression:** A lot above 20% moisture / 20 °C for >24 h raises a heating notice and a Night debit from the same persisted values.

**Negative regression:** A cool lot below threshold raises no notice and takes no heating debit.

#### GB-03 — Published resale anchor is not the cash realisation [Medium]

Evidence class: source-verified. The 800,000¢ opening resale is a persisted book anchor (`engine/scenario.ts#STRUCTURES:103-109`); live quotes use `engine/machinery.ts#realisticResaleValueCents:477-491` with `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` and hours/age via `transaction-friction.ts#appraisalResaleCents`..

**Fix:** Publish book and cash bases separately; keep sale handlers on the engine value.

**Positive regression:** A sale quote equals the haircut-adjusted engine value and NAV uses the book basis once.

**Negative regression:** No anchor-only pricing or double haircut.

#### GB-01 — `repairStructureToolEntries` is a filter alias, not a separate registration [Low]

Evidence class: source-verified. `tools/registry/machinery-repair.ts:572` is `repairToolEntries.filter(name === 'repair_structure')`; registration uses `repairToolEntries` (`tools/registry/machinery.ts:1547`). The structure branch mutates `state.structures` (`machinery-repair.ts:297-395`)..

**Fix:** Cite `machinery-repair.ts#repairToolEntries` → `repair_structure` in the tool map; label the slice documentation-only.

**Positive regression:** One provider-visible repair tool restores a failed bin/silo.

**Negative regression:** No agent expects the slice to be a second registration or double-charges a repair.


## Now-fixed items (claim re-verified as resolved)

`binEntryAllowed` (`engine/drying.ts:1000`), `mycotoxinRiskIndex` (`:751`) and the `binPrepSpoilageMultiplier`/failed-structure multipliers at Night (`engine/market-system.ts:386-388`) are live — the stale 'dormant helper' claims are resolved. source-verified.

`repairStructureToolEntries` exists (`tools/registry/machinery-repair.ts:572`) — the stale 'absent' claim is resolved; only the alias nuance remains (GB-01). source-verified.

## Withdrawn / downgraded historical claims

- Stale 'dormant helper' and 'absent repair tool' claims are withdrawn.

Every open finding above was re-derived from current source at re-audit time; no finding was carried over on prior-report authority alone.
