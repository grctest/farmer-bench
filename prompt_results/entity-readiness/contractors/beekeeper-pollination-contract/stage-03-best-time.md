# Stage 3 — Best time to engage

**Gate verdict: Fully functional** (source-verified), with one wording caveat.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Bloom forecast visible | Pass | Offers carry `startDay`, `endDay`, `cropId`, `acres`, `requiredHives`, `settlementRisk`. |
| Window tied to real bloom | Pass | GDD 50%–70% target offsets from the stand's `gddAccrued`/`gddTarget` (`registry-apiary-contracts.ts:88-141`). |
| Fallback defined | Pass | Nectar season 60–240 from `apiary.json:14-15`; code `registry-apiary-contracts.ts:146-153,204-217`. |
| Accept before bloom | Pass | Acceptance requires `offer.startDay > clock.day` (`371-385`). |
| Accept after offer start | Not possible | See notes. |

## Trace

- **Tool / schema:** `manage_bees action=offers` (optional `fieldId`, `cropId`)
  then `accept_contract` (`registry-apiary-contracts.ts:236-264,318-370`).
- **Handler / engine:** `pollinationOffers` computes a start/end window per
  pollination-sensitive stand from daily GDD weather (`88-145`), marks
  `observationOnly` when the window already started (`129`), and publishes the
  settlement-risk string (`134-139`).
- **Bloom strings:** "crop in bloom", "projected bloom from <stage>",
  "projected window elapsed", "calendar bloom fallback", "nectar season
  fallback" (`134-139,213-215`; factors `bees.ts:466-483`).
- **Persisted state:** the accepted contract stores `startDay`/`endDay`, and
  `assertApiaryContracts` requires `acceptedDay < startDay` for a same-year
  contract (`invariants-livestock.ts:549-550`).
- **Observation / alert:** offers payload; bloom alerts in `bees.ts:846-853`.
- **Ledger / NAV:** none at offer time.
- **Source symbols:** `pollinationOffers`, `apiaryBloomActive`,
  `boundedDay`.
- **Evidence class:** source-verified; runtime not re-probed.

## Notes

The documented best practice "accept before bloom begins **and after the offer
ID's startDay**" cannot be satisfied: the handler rejects any offer whose
`startDay <= clock.day` (`371-385`). The real rule is "accept before
`startDay`". This is a wording mismatch in the design text, not a code defect;
recorded here rather than as a finding because the code's rule is the safe one.
