# Stone, bruise and rock ingestion — agent-readiness audit (v2 re-run)

**Lens:** stone load docks root-crop value, and rock without a trap bills repair and
downtime. **Persona:** an AI agent running one fixed-seed 365-day season through
the public tool surface (no live model provider). **Seed:** `1`.

**Verdict: NOT-READY for this lens.** The stone/rock helpers are real and the
whole-field harvest seam settles them correctly, but the default run never
reaches that seam: every opening field is zoned, and the zoned harvest path
(`settleZonedHarvest` / `harvestZone`) contains no stone dockage, no rock
ingestion, no repair bill and no downtime. The only mitigation the code can
price (a combine rock trap) has no writer anywhere in the tool or engine
surface, so it cannot be engaged in a real run. Stone still moves NAV through
the environmental-quality bucket and is readable in observation, so the lens is
partially observable but not cash-settling on the path an agent actually plays.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Stone load/ceiling/risk and machine condition are readable; rock risk, trap state and the stone-pick hint are not; the sales slice is pruned to nothing. |
| 2 | Stone scoring | [02-stone-scoring.md](02-stone-scoring.md) | `stoneBruiseDockagePct` is live only in whole-field harvest, and is applied twice there (quantity and value); the zoned path ignores it. |
| 3 | Dockage at sale | [03-dockage-at-sale.md](03-dockage-at-sale.md) | The docked lot value is the payable basis only while it is below the market quote; quantity dock always shows, value dock is market-masked. |
| 4 | Rock ingestion | [04-rock-ingestion.md](04-rock-ingestion.md) | `rockIngestionOutcome` posts a real 25,000c repair plus an extra seeded stone bill and 2-day downtime — but only on the whole-field path, and the trap is unreachable. |
| 5 | Downtime | [05-downtime.md](05-downtime.md) | `applyHarvestDowntime` sets `outOfService`/`readyTick`; binding is refused and the Night pass clears it. The downtime number itself is write-only. |
| 6 | Wiring | [06-wiring.md](06-wiring.md) | `crop-completion.ts` → `applyHarvestCompletion` is wired, but the scheduler's zoned D/E branch skips that completion, so the wiring is dead on the default farm. |
| 7 | Mitigation payoff | [07-mitigation-payoff.md](07-mitigation-payoff.md) | Stone picking removes a class (+16,000c NAV each) but needs a 1.5M-cent picker; the rock trap cannot be engaged. Under seed 1 the whole-field harvest differs (0 vs −42,000c), the zoned one does not (0 vs 0). |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Cash, NAV and downtime effects are each demonstrated by a seed-1 probe; the committed persona lens that names this prompt prices herd health, not stone. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked list.

## Evidence labels

- **source-verified** — read in this checkout (file/symbol cited).
- **runtime-probed** — executed here with `bun` against seed `1`, no test suite.
- **committed-artifact** — read from a checked-in artifact.
- **advisory-only** — exported/published but with no settlement caller.

No full 365-day replay was executed: the operator forbids the test suite for
compute reasons and a year on the 1 m realism grid is the expensive case. The
year-level evidence is the committed scripted-year artifact plus the targeted
seed-1 probes documented in each stage.

## The one-paragraph answer

An agent can read `stoneLoad` (opening F-001 is 2), the crop's `stoneCeiling`,
the projected bruise risk before/after a pick, and machine condition. It can
book a `stone_pick` work order, but it must first buy or lease a stone picker
(none is in the opening fleet, and no contractor offers stone picking). If it
harvests through the normal zoned path, stone changes nothing at settlement:
a seed-1 probe harvested the same 5,618 units worth 5,191,032c at stone load 0
and 3. If it harvests through the whole-field path (contractor/co-op harvest,
or a purchased field with no zones), stone both cuts the lot and bills rock
damage: at stone 2 the lot lost 12% of quantity and 22.6% of value, cash fell
42,000c and the machine went out of service for two days. The trap that would
avoid the cash hit has no way to be engaged.
