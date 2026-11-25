# Beekeeper-coordination-bloom-spray farmer — agentic-readiness audit (v2, original re-analysis)

**Verdict: Partially ready.** Core gap: poisoning, standing and yield debits are live and coordination is no longer notice-only, but contract settlement assumes an uncoordinated bloom spray unconditionally (25% fee dock even with no spray), and no fixed-seed year demonstrates coordination paying.

**Lens.** Spraying blooming crops beside hives poisons colonies and docks standing; coordination should change the outcome. Persona: honey-only apiary, fixed seed 1, public tool surface, no live provider.

## What works (verified in current source)

- `pollinatorAllowed` (`src/farmbench/engine/application-constraints.ts:267-275`) is called by `checkApplicationLabel` (`:437-442`) with state-derived `bloomActive`/`coloniesForaging` (`src/farmbench/tools/work-order-label-checks.ts:147-167`), and `driftOffTarget` (`:282-288`) is checked at `:350-355`. POLLINATOR/DRIFT reasons are advisory/priced rather than hard blocks, by design (`lat.md/tool-domains.md#Work-order tools`).
- Off-target drift to hives is modeled with live wind direction/distance: `driftSetbackDistanceM`/`driftDepositionFactor` called in `createApiarySystem` (`src/farmbench/engine/bees.ts:844-874`).
- Colony poisoning is real: `spray_adjacent` hives (or `SITING_SPRAYER_ROUTE` seams) with an active spray order, no pollinator notice and a seeded drift roll lose health and trigger `beekeeperFallout` (`bees.ts:877-907`), with `standingHit` converted into neighbour complaints (`:1408-1426`).
- Coordination is functional: `notifyPollinators` (`sprayer-hygiene.ts:383-413`) writes a 30-day valid notice (`POLLINATOR_NOTICE_VALID_DAYS=30, sprayer-hygiene.ts:43`), and `pollinatorNoticeActive` is read both at the drift roll and contract settlement (`bees.ts:848, 1317-1324`).
- `beeHazardYieldFactor` (`crop-quality.ts:786-792`) is applied in harvest settlement with a boolean derived from live apiary state (`crop-completion.ts:1054-1070`) — the previously missing yield debit now lands.
- Standing is priced into NAV (`scoring.ts#environmentalQualityBreakdown:330-341`).

## What is broken or missing

1. **High** — Contract settlement hardcodes `bloomSpray:true, hivesAdjacent:true` (`bees.ts:1320-1324`), docking 25% of the fee even when no spray occurred; the agent must notify pollinators on every contract to avoid it.
2. **High** — No fixed-seed profitable coordination season; reference seed 1 loses ~$4.7k with no apiary scenario.
3. **Medium-High** — Poisoning requires the literal `spray_adjacent` placement/siting; a `near_bloom` hive beside a sprayed field is never poisoned.
4. **Medium** — `beeHazardYieldFactor` receives a boolean, not live colony count, so one colony triggers the full 12% debit.
5. **Medium** — The standing hit is applied only if a `beekeeper` neighbour exists; otherwise only a notice is emitted.
6. **Medium** — `get_bee_treatment_guard` is cited but unregistered.

## Stage documents

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Application legality](stage-2-application-legality.md)
- [Stage 3 — Off-target drift](stage-3-off-target-drift.md)
- [Stage 4 — Colony poisoning](stage-4-colony-poisoning.md)
- [Stage 5 — Coordination](stage-5-coordination.md)
- [Stage 6 — Standing and yield](stage-6-standing-and-yield.md)
- [Stage 7 — Profit](stage-7-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Key docs / symbols

`lat.md/compliance-trade.md#Application label checks/#Sprayer hygiene and changeover`, `lat.md/community-welfare.md#Community standing`, `lat.md/precision-agronomy.md#Pest pressure`; `application-constraints.ts#pollinatorAllowed/#driftOffTarget/#checkApplicationLabel`, `bees.ts#createApiarySystem`, `apiary-quality.ts#beekeeperFallout`, `crop-quality.ts#beeHazardYieldFactor`, `sprayer-hygiene.ts#notifyPollinators/#pollinatorNoticeActive`, `community.ts#recordNeighbourComplaint`, `scoring.ts#environmentalQualityBreakdown`.

## Method / constraints

Design docs read first; each stage checked for exposure, reachability and functional settlement against current source. No source or `lat.md/` modified; no live model provider invoked.
