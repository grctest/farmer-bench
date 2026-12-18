# Moisture, shrink and drying — agent-readiness audit (re-run)

Lens: **shrink and drying fees take the wet-grain money while the published moisture-discount helpers may be dead.** Persona: an AI agent playing one fixed-seed (`--seed 1`) 365-day season through the public tool surface, deciding per lot whether to dry or sell wet and reconciling the ticket against cash. No live model provider was invoked.

**Verdict: READY-WITH-GAPS.** The core money path is real: `elevatorScaleShrink` and `elevatorDryingFeeCents` reach paid bushels and cash on `settle_elevator`, `dry_batch` mutates moisture/grade/quantity and posts costs, and the ticket reconciles to the posted cash or fails closed. The gaps are material for an AI agent: `moistureDiscountCents` and `drydownMoisture` never reach a settlement (their only caller is the preview), the **same wet lot is charged different drying fees by different outlets** (8 c/bu/point at `settle_elevator` vs the catalog midpoint, 6 for corn, at `sell_spot`/night fill/forward), and `get_elevator_matrix` prints a ticket that omits scale shrink and the high-moisture grade haircut while showing an uncharged moisture discount as a "grade discount".

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Moisture and the uncharged discount preview are visible; shrink and drying fee are not. |
| 2 | Harvest moisture | [02-harvest-moisture.md](02-harvest-moisture.md) | `estimateHarvestMoisture` stamps the lot and is observable; `drydownMoisture` is a no-op preview. |
| 3 | Published discount helpers | [03-published-discount-helpers.md](03-published-discount-helpers.md) | `moistureDiscountCents` has no settlement caller; its buyer-terms seam has no writer. |
| 4 | Drying decision | [04-drying-decision.md](04-drying-decision.md) | `estimateDrying` is reachable; `grainGradeAfterDrying` really regrades a lot. Estimate omits fuel cents. |
| 5 | Shrink and fees | [05-shrink-and-fees.md](05-shrink-and-fees.md) | Both reach net cash at the elevator; the drying rate is not one authority. |
| 6 | Ticket reconciliation | [06-ticket-reconciliation.md](06-ticket-reconciliation.md) | Ticket lines sum to posted cash or the call fails closed. |
| 7 | Dry-versus-wet choice | [07-dry-versus-wet-choice.md](07-dry-versus-wet-choice.md) | Both routes post real cash on seed 1; drying won by 29,563c on the probe. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Committed settlement scenario reconciles; no committed 365-day grain harvest. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked findings and file/symbol-level fixes.

## Evidence labels

- **source-verified** = read in this checkout.
- **committed-artifact** = committed doc or reference artifact.
- **runtime-probed** = executed here through the real dispatcher on seed `1` with inline `bun -e` (no repo file written, no test suite run).
- **historical** = CHANGELOG / lat.md record of a past change.

## What was executed

Three inline fixed-seed probes (all on `createRun({ seed: '1' })`):

1. A 1,000 bu corn lot at 20% moisture, `grade: 'high moisture'`, sold wet via `settle_elevator`, dried then sold, previewed via `get_elevator_matrix`, and sold via `sell_spot` in the evening phase.
2. A lot dried to 16% then sold at the elevator versus at spot, to test the `dryingFeePaidCents` credit.
3. `settle_elevator` with absurd caller marks to confirm they are echoed and ignored.

No test suite (`bun test`, golden, property) was run. The committed `docs/reference/scripted-year-baseline.json` supplies the 365-day and fixed-seed settlement evidence cited in stages 7–8.
