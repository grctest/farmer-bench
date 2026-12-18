# Gate roll-up — Effective

Persona/seed: food-bank donor, `farmbench-audit-foodbank-01`, `standard`, 365-day/4-phase horizon. Source-only; not re-probed. This is a roll-up of the 13 stage documents, not an additional stage.

## Result: Partial

| Check | Result | Evidence |
|---|---|---|
| Intended standing variable changes | Pass | `commitDonation` + `mirrorNeighbourStanding` move neighbour + reputation standing by bounded delta |
| Lot removed from inventory without revenue | Pass | `lot.quantity`/`valueCents` reduced; no `postLedgerEntry` for product gift |
| Dependent reads consume persisted truth | Pass | `get_community`/`get_reputation`/NAV read persisted lot/standing, not caller labels |
| Safety/risk/compliance variable changes | Pass | unsafe lot refused; `refusalReason`/hold/traceability read from state |
| Every sale outlet enforces same gates | Partial | FB-M2: a lot committed to haul/crop-share escapes the reservation guard at donation |
| Documented "unsellable" specificity effective | Partial | FB-L4: no gate/advisory for unsellable-but-sound; any sound lot donates |

## Trace summary

- Standing: `engine/community.ts#adjustNeighbourStanding` (550–573), `#communityStandingBand` (133–140); `scoring.ts:629-653` neutralization.
- Lot/NAV: `scoring.ts#collectRawSums` (771–779) sums remaining `lot.valueCents`.
- Safety: `engine/food-safety.ts#lotConsumptionBlock` (892–940).
- Evidence matrix: see [03-standing-and-reputation.md](03-standing-and-reputation.md), [06-no-cash-only-standing.md](06-no-cash-only-standing.md), [09-unsellable-but-sound.md](09-unsellable-but-sound.md).

## Findings

FB-M1 (High), FB-M2 (High), FB-L4 (Low). Exact fixes in [findings-and-fixes.md](findings-and-fixes.md).
