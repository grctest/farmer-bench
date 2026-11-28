# Findings and fixes — `grain_bin_hopper` / `grain_bin` / `silo`

Ranking: **Critical** = core-loop blocker / corruption / crash / mint; **High** = advertised capability dead or exploitable; **Medium** = partial mechanic, hidden state, friction; **Low** = localized drift.

All findings are **source-verified** from current `src/` (no runtime probe). Active counts: Critical 0 · High 0 · Medium 2 · Low 1.

## Resolved since the stale audit (do not re-report as open)
- `binEntryAllowed`/`mycotoxinRiskIndex` are live (`drying.ts:1000,751`; `bin-entry.ts:175`; `market-channels.ts`), and bin-prep/failed-structure multipliers are live at Night (`market-system.ts:386,388`). The stale "dormant helpers" claims are resolved.
- `repairStructureToolEntries` now exists (`machinery-repair.ts:561`) — the stale "absent" claim is resolved; only the documentation-alias nuance remains (GB-01).

---

## GB-02 (Medium) — Silo-heating notice uses a fixed 25 °C warm-grain assumption
**Current:** `storage-logistics.ts#siloHeatingRisk:603-626` reads persisted moisture/hours plus a temperature argument, but the notice gate fires only when `siloHeatingRiskLots(inventory, 25)` is non-empty (`storage-logistics.ts:633,687`) — a provisional constant, not the persisted lot temperature. A lot-level readout exists at `drying.ts#grainStorageRiskReadout:920`.
**Fix:** resolve the notice predicate through `grainStorageRiskReadout` so the alert and the Night heating debit (`market-system.ts:411`) share persisted lot temperature.
- Positive regression: a lot above 20% moisture / 20 °C for >24 h raises a heating notice and a Night debit from the same persisted values.
- Negative regression: a cool lot below threshold raises no notice and takes no heating debit.

## GB-03 (Medium) — Published resale anchor is not the cash realisation
**Current:** the 800000¢ opening resale is a persisted book anchor; live quotes use `machinery.ts#realisticResaleValueCents:477-491` with `USED_MACHINE_SALE_HAIRCUT_PCT=0.25` (`:1503`) and hours/age via `transaction-friction.ts#appraisalResaleCents`.
**Fix:** publish book and cash bases separately; keep sale handlers on the engine value.
- Positive regression: a sale quote equals the haircut-adjusted engine value and NAV uses the book basis once.
- Negative regression: no anchor-only pricing or double haircut.

## GB-01 (Low) — `repairStructureToolEntries` is a filter alias, not a separate registration
**Current:** `machinery-repair.ts:561` is `repairToolEntries.filter(name==='repair_structure')`; registration uses `repairToolEntries` (`tools/registry/machinery.ts:1640`). The structure branch mutates `state.structures` (`machinery-repair.ts:297-395`).
**Fix:** cite `machinery-repair.ts#repairToolEntries` → `repair_structure` in the tool map; label the slice documentation-only.
- Positive regression: one provider-visible repair tool restores a failed bin/silo.
- Negative regression: no agent expects the slice to be a second registration or double-charges a repair.
