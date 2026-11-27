# Flower-zone specialist farmer (per-zone cuts and lot integrity) — agentic readiness audit (v6)

## Overall verdict

**Not functional.** Field zones, per-zone planting/harvest fan-out, bounded acreage, mixed-field notices and zone alerts are implemented for catalog crops, but there is no flower crop id, no per-zone stem/bunch unit, and no zone-level cut counter. `fieldRollupCropId` collapses zone stands to one crop id, so even a hypothetical flower block would lose per-zone product identity at rollup. A generic zone path never exercised by a cut crop is evidence of absence, not proof of a flower loop. No runtime success claimed.

- **Technical support:** Not functional for flower zones; generic zone mechanics are partially functional. See Critical FZ-01…FZ-04.
- **Economic viability:** Not verifiable. No fixed-seed zoned flower run executed; committed whole-farm baseline is not a per-zone flower comparator (`README.md:3`, committed-artifact).

## Scope

`prompts/96-flower-zone-specialist-farmer.md` §3 stages 1–8: orientation, zone setup, per-zone planting, per-zone cut counts, units and quality per zone, lot IDs and no bushel fallback, repeat-cut parity, observation/durability/profit. Whole-farm rotation, fertility, pest control and value-added excluded except where a zone decision changes a cut, unit or lot. Seed 1 (header only, **not executed**), `standard` ruleset (`README.md:13`; zone helpers present under standard per `lat.md/agent-readiness.md:25`), default opening, 365-day horizon.

## Method and evidence labels

Prompt read in full; all non-test `lat.md/*.md`, `README.md`, `CHANGELOG.md` read before current `src/`; prior audits only as leads. Chain: `TOOL_REGISTRY` → schemas/aliases → availability → validation → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/NAV → invariants, with live-caller searches for each zone helper. Labels: **source-verified**, **committed-artifact**, **historical**. **Nothing runtime-probed**.

## Severity counts

| Critical | High | Medium | Low |
|---:|---:|---:|---:|
| 4 | 2 | 1 | 0 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Zone setup | Fully functional | [stage-2-zone-setup.md](stage-2-zone-setup.md) |
| 3 Per-zone planting | Partially functional | [stage-3-per-zone-planting.md](stage-3-per-zone-planting.md) |
| 4 Per-zone cut counts | Not functional | [stage-4-per-zone-cut-counts.md](stage-4-per-zone-cut-counts.md) |
| 5 Units and quality per zone | Not functional | [stage-5-units-and-quality-per-zone.md](stage-5-units-and-quality-per-zone.md) |
| 6 Lot IDs and no bushel fallback | Not functional | [stage-6-lot-ids-and-no-bushel-fallback.md](stage-6-lot-ids-and-no-bushel-fallback.md) |
| 7 Repeat-cut parity | Not functional | [stage-7-repeat-cut-parity.md](stage-7-repeat-cut-parity.md) |
| 8 Observation, durability and profit | Not verifiable | [stage-8-observation-durability-and-profit.md](stage-8-observation-durability-and-profit.md) |

## Top open issues

1. **FZ-01 (Critical):** no flower crop id for zone planting (`schemas.ts#CROP_IDS:43`).
2. **FZ-02 (Critical):** no per-zone stem/bunch unit (`storage-state.ts#InventoryLotState:39`).
3. **FZ-03 (Critical):** no zone-level cut counter or cut-number argument (`crop-completion.ts#applyHarvestCompletion:1209`).
4. **FZ-04 (Critical):** `fieldRollupCropId:998` collapses distinct zone stands to one crop id, losing per-zone flower identity.
5. **FZ-05 (High):** no bushel-fallback guard tying a zone lot to a non-grain unit.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
