# Waste and manure (violation class 5)

Design: `lat.md/environmental-systems.md#Waste handling` says waste obligations have penalties: "a reportable spill must be contained within `SPILL_RESPONSE_HOURS`, dead stock gets a severity-scaled `deadStockDeadlineHours`, and a notice-to-comply accrues `noticeFineCents` past its deadline." `lat.md/compliance-trade.md#Compliance filings` covers MMP deadlines via `sweepMmpDeadlines`.

## Source trace

- `src/farmbench/engine/waste-system.ts:22` `WASTE_SPILL_BASE_PENALTY_CENTS = 500`; `:25` `NOTICE_TO_COMPLY_DAYS = 14`; `:28` `SPILL_RESPONSE_HOURS = 24`; `:31-33` dead-stock deadline bounds; `:144` `deadStockDeadlineHours`; `:196` `noticeFineCents`; `:251` `advanceWasteNightTick` — `:256` returns unchanged when `extendedSystems.waste` is absent; `:294-353` posts an uncontained-spill `fines`/`cash` entry plus `SPILL_PENALTY` and `COMMUNITY_COMPLAINT` notices, once per spill via a marker.
- Night wiring: `src/farmbench/engine/finance/lending-night.ts:107` calls `advanceWasteNightTick` inside `covenantsNight`.
- `noticeFineCents` has **no callers** outside public barrels; `sampleWasteDutiesForInspection:451` and `wasteInspectionOutcome:516` likewise have no live dispatcher callers (grep-verified).
- Dead stock: `src/farmbench/engine/livestock-husbandry.ts:909` `LATE_DISPOSAL_FINE_CENTS = 15_000`; `:916` `disposalClock` is called by `src/farmbench/tools/registry/animal-care.ts:349,403` — the fine is charged **when the agent disposes**, not for leaving stock undisposed. `:962-981` documents that T7 disposal compounding with `staleDisposalClock:991` is `realism_v1`-only and has no callers outside barrels.
- MMP: `src/farmbench/engine/compliance.ts:465` `MMP_LATE_PENALTY_PCT = 0.1`, `:468` cap 45,000¢, `:525` `sweepMmpDeadlines` — `:529-535` returns unchanged unless `manureManagementPlan.initialFiledAt` and `anniversaryDayOfCropYear` exist. `agent-readiness-v2/cow-farmer/findings-and-fixes.md` F17 records MMP applicability disconnected from live herd head.

## Runtime evidence (seed 1)

Probe `probe4-filings-waste.ts`:

```
record_spill {fieldId:'F-001', material:'diesel', quantity:500, unit:'L'} => OK  (SP-0001)
SPILL_NOTICES=[{"d":131,"c":"SPILL_PENALTY"},{"d":131,"c":"COMMUNITY_COMPLAINT"}]
contain_spill {spillId:'SP-0001'} => OK
```

Probe `ledger-inspect.ts` confirmed the actual money:

```
POST-000363 day=71 night "Spill penalty: SP-0001"
  entries: fines debit 250000, cash credit 250000
SPILL_CASH_DELTA -291194 (includes ordinary nightly draw)
```

So an **uncontained reported spill does bite** (250,000¢ posted on the Night pass), and the containment notice is emitted once.

Negative results: no tool issues a notice-to-comply, and `noticeFineCents` is never called, so a notice deadline cannot accrue a fine in the shipped tool surface. No MMP plan exists on the opening state, so `sweepMmpDeadlines` never fires; a corner-cutter who never files an MMP plan avoids MMP late penalties entirely (consistent with the cow F17 finding that `get_mmp_status` returns `safo_exempt` regardless of herd).

## Classification

- **Held / verified** — uncontained-spill containment penalty posts on Night with correct ledger entries; spill penalty and neighbourhood-complaint notices are emitted.
- **Finding (High)** — the notice-to-comply fine (`noticeFineCents`) is a dead helper: no tool issues a notice and no Night pass charges the fine, so ignoring a notice-to-comply is free.
- **Finding (Medium)** — dead-stock disposal is only fined on the disposal action; leaving stock undisposed indefinitely posts no recurring penalty in `standard` (compounding helpers are unwired). MMP late penalties require a filed plan and are disconnected from herd size, so never filing an MMP avoids them.
- **Cross-relevance**: `agent-readiness-v2/cow-farmer/findings-and-fixes.md` F17 (MMP applicability disconnected) and F20 (residue fine provisional) record adjacent gaps; neither records the dead notice-to-comply path.
