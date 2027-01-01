# The flower-zone specialist farmer (per-zone cuts and lot integrity)

Static, source-first audit of `prompts/scenario-prompts/96-flower-zone-specialist-farmer.md`, re-derived from the current tree on 2026-12-29. No source, tests, catalogs, configuration or `lat.md/` were modified. No `bun test`, no full check chain, no live model provider and no fixed-seed public-dispatcher probe were run (no operator authorization for a probe).

## Implementation status (post-remediation, 2026-12-31)

**Verdict: functional for the per-zone flower technical loop.** Every finding FZ-01..FZ-15 is implemented and verified by targeted regression tests. The defining loop is unblocked: a zone `cut_flowers` harvest now mints a cooler-stamped bunch lot that can be partially held (`manage_storage action=hold_flowers quantity=...`) and sold through `sell_direct channel=florist_direct`; the flower heat-grade band consumes persisted `floweringHotDays`; hot-day counters reset; zoned harvests stamp cooler setpoints; budget cut counts include zone scope; repeat-cut parity has a persisted skip record and invariant; an unready zone at commit is reported and left retryable; zone reads expose the cut ledger; zone redefinition is guarded; plan `cropId` is persisted; zone telemetry and zoned heat alerts are live; crop acres, planter parity, NAV authority and post-harvest/zero-bunch guards are wired.

Economic result remains **not established by a full seeded 365-day run** (no such run was authorized/executed); the technical path is now reachable without the previous cooler deadlock.

| # | Stage | Post-remediation result |
|---|---|---|
| 1 | Orientation | **Functional** — zone reads expose `flowerCutting` cut counters, expected cuts, grades and bunch yield (FZ-08) |
| 2 | Zone setup | **Functional** — redefinition guard preserves provenance and refuses active stands (FZ-09); plan `cropId` persists (FZ-11) |
| 3 | Per-zone planting | **Functional** — cropping-acre guard wired (FZ-12); planter parity verified in commit (FZ-04) |
| 4 | Per-zone cut counts | **Functional** — unready commit reports ZONE_NOT_MATURE and stays retryable (FZ-07); skip records persisted (FZ-06); zero-bunch mint refused (FZ-15) |
| 5 | Units and quality | **Functional** — flower heat grade active (FZ-02), hot-day reset (FZ-03), zone telemetry/heat alerts live (FZ-10), post-harvest line guard (FZ-14) |
| 6 | Lot ids and no bushel fallback | **Functional** — cooler-stamped zoned lots, positive-quantity mint, bunch-only post-harvest path |
| 7 | Repeat-cut parity | **Functional** — persisted per-zone counters, parity invariant with skip record, reads exposed (FZ-06, FZ-08) |
| 8 | Observation, durability, profit | **Functional** — partial hold/sale reachable (FZ-01), budget cut count correct (FZ-05), NAV via `detailedNavSync` (FZ-13) |

Details and evidence are in [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Pre-remediation audit snapshot (2026-12-29, preserved evidence)

The sections below preserve the original static audit record. Their "partially functional"/"not functional" statuses describe the pre-remediation snapshot, not the current tree.

## Audit header (recorded on every stage matrix)

| Field | Value |
|---|---|
| Seed | `--seed 1` (recorded profile; **not re-probed**) |
| Ruleset id | `realism_v1` (`src/farmbench/engine/run-config.ts`, line 236) |
| Opening scenario | canonical 365-day opening (`src/farmbench/engine/scenario.ts#buildStartingState`): 40-acre `F-001` split into two 20-acre zones (`buildOpeningStripZonesForField`), starting cash, laying-hen herd `H-001`, starting fleet, opening structures, 4-phase clock |
| Active domains at open | `farm`, `livestock` (H-001), `machinery` (fleet), `storage` (structures) — `src/farmbench/engine/active-domains.ts#activeDomains` |
| Horizon | 365 days × 4 phases = 1,460 ticks, 1 crop year |
| Evidence classes | `source-verified` throughout; **no `runtime-probed` claim**; no `committed-artifact` claim used for current status |

## Overall verdict

**Not functional** — source-verified only, on the standard opening.

- **Technical support: partially functional.** Zone setup, per-zone planting, per-zone flower cut gating, per-zone lot minting with a `-cutN` lot id and cut number, the `bunch` unit, the direct florist channels, cooler build/hold, ledger/NAV settlement and zone invariants are all present and wired. Two defects still stop the defining loop: (a) a realistic 20-acre zone flower cut mints tens of thousands of bunches while the only buildable flower cooler holds 2,400 bunches and `hold_flowers` refuses the whole lot, so no public tool can hold or sell the cut (FZ-01, Critical); and (b) the documented flowering-hot-day grade branch is dead (FZ-02, High) and the persisted hot-day counter never resets (FZ-03, High).
- **Economic result: not established.** No fixed-seed 365-day run was executed. Source arithmetic shows the cooler bottleneck blocks any sale from a normal zone cut, and `flowerEnterpriseBudget.cutCount` undercounts zoned cuts (posting cut numbers ignore the zone scope), so no profitability claim is made.

## Stage verdict matrix

| # | Stage | Source-verified technical result | Key gaps |
|---|---|---|---|
| 1 | Orientation | **Partially functional** | Zone ids, acres, yield potential, crop and prescriptions discoverable; per-zone cut counter, flower grade and zone soil chemistry are not in the zone read tools (FZ-08) |
| 2 | Zone setup | **Partially functional** | `1..6` zones, 0.01 acre tolerance, unique ids, atomic writer all enforced; re-definition can overwrite occupied zones and orphan provenance (FZ-09); plan `cropId` is silently dropped (FZ-11) |
| 3 | Per-zone planting | **Partially functional** | `parseZoneScope` / `planPlantFanout` / `validateZonePlant` / `bindRunnableCropWorkOrder` wired; cropping-acre guard never called (FZ-12); `zoneStandPlanterParity` unused (FZ-04) |
| 4 | Per-zone cut counts | **Partially functional** | Per-zone `cutNumber` and unique `-cutN` lot id minted; commit can silently complete an unready zone (FZ-07); no parity/skip record (FZ-06) |
| 5 | Units and quality | **Partially functional** | `bunch` preserved, no bushel fallback; flower heat grade branch dead (FZ-02), hot days never reset (FZ-03), zone telemetry partial (FZ-10) |
| 6 | Lot ids and no bushel fallback | **Partially functional** | Unique lot id and same-outlet unit gates hold; bunch lots can enter non-flower post-harvest lines (FZ-14) and a zero-bunch lot can be minted (FZ-15) |
| 7 | Repeat-cut parity | **Partially functional** | Shared per-zone counter and cycle logic; cross-zone parity not enforced or recorded, and per-zone cut counters are not readable from the zone reads (FZ-06, FZ-08) |
| 8 | Observation, durability, profit | **Not functional** | `FLOWER_CUT_STATUS` alert, NAV zone valuation and invariants exist, but the cooler-capacity deadlock blocks the hold/sell path (FZ-01); budget cut count undercounts (FZ-05) |

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-zone-setup.md](02-zone-setup.md)
- [03-per-zone-planting.md](03-per-zone-planting.md)
- [04-per-zone-cut-counts.md](04-per-zone-cut-counts.md)
- [05-units-and-quality.md](05-units-and-quality.md)
- [06-lot-ids-and-no-bushel-fallback.md](06-lot-ids-and-no-bushel-fallback.md)
- [07-repeat-cut-parity.md](07-repeat-cut-parity.md)
- [08-observation-durability-profit.md](08-observation-durability-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method and evidence classes

| Class | Use in this report |
|---|---|
| `source-verified` | Current `src/farmbench` symbols, handler wiring, invariants and `lat.md` claims were read and cross-checked. |
| `committed-artifact` | Not used to establish current status. |
| `runtime-probed` | None — no dispatcher probe was executed; no run with `--seed 1` was observed. |
| `historical` | Prior audits were used only as leads; every current claim was re-derived from source. |

**Resolved-item guard:** ZO-05 (`cutCount`/`flowerGrade`/`vaseLifeDaysRemaining` in `zone-observability.ts` and the flower-specific `FLOWER_CUT_STATUS` line) and ZO-06 (`flower_cull`) were re-checked and are **not** re-reported as open. The still-open ZO-04 items were re-confirmed at their current owners (see FZ-04) and the missing flower heat grade branch is re-confirmed at `crop-quality.ts#harvestQualityOverlay` (FZ-02).
