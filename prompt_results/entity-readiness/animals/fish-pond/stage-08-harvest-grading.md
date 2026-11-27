# Stage 8 — Harvest execution and product grading

**Verdict: Mostly functional.** Integer `fish` lot with persisted grade from pond health; work order rollback present. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `harvestFishPond` creates `productId:'fish'` lot, integer lb | `src/farmbench/engine/animal-enterprises.ts:817-865` | source-verified |
| Grade A ≥85%, B ≥70%, else C | `animal-enterprises.ts:123-126`, `:286-292` (`fishGrade`) | source-verified |
| Multipliers 1.1 / 1.0 / 0.85 | `animal-enterprises.ts:101-107` | source-verified |
| Immature harvest downgraded to C/B | `animal-enterprises.ts:823-832` | source-verified |
| Rejected/incomplete work order does not mint fish | `animal-enterprises.ts:792-810` | source-verified |

## Full trace

- **Public tool / exact schema.** `harvest_fish_pond(pondId, workOrderId)`; no caller grade/weight.
- **Handler.** Uses `pond.fingerlings` after nightly mortality (no double survival penalty), `growthFactor=min(1,growthDays/120)`, `quantityLb=round(survivors*1.5*growthFactor)`, `grade=fishGrade(pond.healthPct)` with immature downgrade, `valueCents=lb*fishProvisionalPrice()*multiplier`; marks work order complete and clears pond fish fields.
- **Night caller.** Growth/mortality Night ticks precede harvest.
- **State + invariants.** Lot id unique via `uniqueNoticeId`; integer quantity; pond retains `residueLb`.
- **Observation / alert.** `POND_HARVEST_READY`; rejection codes specific.
- **Ledger / NAV.** Lot value carried to sale; no immediate cash.
- **Exact source symbols.** `harvestFishPond` `animal-enterprises.ts:770`; `fishGrade` `:286`; `FISH_GRADE_HEALTH_THRESHOLDS` `:123`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Health grade is persisted pond truth, not a seller label. Pass.
- No 180¢/lb path: `fishProvisionalPrice()` reads catalog `fish-cents-per-lb=500` (`provisional.ts:838-839`). Pass.
