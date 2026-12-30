# Combustion risk

## Scope

An over-moisture bale must risk a one-night combustion loss, not just a quality note.

## Sources

- `lat.md/crops.md#Forage enterprise` — “wet baling above the catalog severe-moisture gate risks a combustion loss of at most 20% in one night”.
- `src/farmbench/engine/forage.ts#WET_BALING_SEVERE_MOISTURE_PCT` (22, from the alfalfa handling profile).
- `src/farmbench/engine/forage.ts#baleForage` — rejects ≥ 22%, stamps `combustionRiskPct` for the (safe, severe) band.
- `src/farmbench/engine/forage.ts#advanceForageNight` — nightly `forage.combustion` draw and loss posting.
- `src/farmbench/engine/forage.ts#FORAGE_COMBUSTION_MAX_LOSS_SHARE` (0.2).

## Hard gate at the severe band

A 24% moisture windrow baling to `field` was refused; the windrow stayed `curing`, no lot
was minted, and a `FORAGE_BALE_BLOCKED` notice carried
`blockedCode: WET_BALING_COMBUSTION_RISK`:

```text
lots 0  windrowStatus curing
Bale order WO-PROBE-BALE-field blocked (WET_BALING_COMBUSTION_RISK); windrow kept for rescheduling
```

`forageLotSaleBlockReason` also refuses to sell any lot with `moisturePct >= 22`
(`WET_BALING_COMBUSTION_RISK`).

## Band risk and one-night loss (seed `1`)

For 18% < moisture < 22%, `baleForage` stamps
`combustionRiskPct = round((moisture − 18) / (22 − 18) × 100)`; at 20% this is 50%.
On a Night, `forage.combustion` is compared with `risk/100`. A hit burns
`min(floor(remainingKg), floor(held.quantity), floor(lot.quantityKg × min(0.2, 0.02 + risk/400)))`
— 14.5% at 50% risk and the 20% cap at 100% risk — consumes inventory, posts a balanced
`losses` debit / `inventory` credit, and emits a `FORAGE_COMBUSTION` notice naming
`manage_forage`.

Observed for a 20% moisture, 18,987 kg bale carried through the Night tick:

| Nights | Field kg | Barn kg | Combustion notices | Field NAV | Barn NAV |
|---|---|---|---|---|---|
| 0 | 18,987 | 18,987 | 0 | 23,584,531 | 23,584,531 |
| 30 | 934 | 969 | 19 | 23,403,842 | 23,404,297 |
| 90 | 38 | 40 | 40 | 23,392,194 | 23,392,220 |

- A single Night through the real facade (`endPhase`: evening→night) dropped 18,987 → 16,209 kg
  (14.5% burned) with the matching ledger loss.
- The combustion share is storage-independent; both field and barn bales have the same
  `combustionRiskPct`. Over 90 nights the combustion draw destroys ~99.8% of the bale.
- Edge probe at `combustionRiskPct = 100`: 5 nights on 10,000 kg left 3,252 kg (0.8⁵ ≈ 0.328),
  confirming the 20% per-night cap.

The lot also carries `heatingRisk = true` above 22% and the advisory alert
`forage:combustion:<lot>` (severity high, enabling tool `manage_forage`).

## Rejection / refusal codes

- `WET_BALING_COMBUSTION_RISK` — bale refusal at ≥ 22% and sale refusal for a wet lot.
- `FORAGE_BALE_BLOCKED` notice with `blockedCode: WET_BALING_COMBUSTION_RISK`; resumable windrow.
- `FORAGE_COMBUSTION` notice on a preventible-night loss.

## Score effect

For the 20% bale, NAV fell 190,689 c after 30 nights and 192,337 c after 90 nights. The
avoided barn cost (0 c under the current table) is dwarfed by the combustion write-down.

## Status

- Evidence class: `runtime-probed` (seed `1`) plus `source-verified`
- Outcome: **enforced** — an over-moisture bale carries a real one-night combustion loss.

