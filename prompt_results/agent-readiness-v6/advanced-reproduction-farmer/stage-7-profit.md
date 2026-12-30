# Stage 7 — Profit

Evidence class: **source-verified arithmetic** (derived from current constants);
**no 365-day fixed-seed run was executed**, so this is not an economic result.

## Verdict

**Not demonstrated.** Source-derived arithmetic shows timed AI is expected
positive for cows and negative for sheep under the default head valuation, and
embryo transfer is structurally loss-making inside one season.

## Published constants (source-verified)

| Constant | Value | Owner |
|---|---|---|
| `SYNC_PROTOCOLS.presynch` | 14 d, 26,000 c, efficacy 1.0 | `engine/advanced-reproduction.ts` |
| `SYNC_PROTOCOLS.ovsynch` | 10 d, 32,000 c, efficacy 1.05 | same |
| `SYNC_PROTOCOLS.co_synch` | 7 d, 38,000 c, efficacy 1.1 | same |
| `EMBRYO_TRANSFER_COST_CENTS` | 250,000 c | same |
| `EMBRYO_TRANSFER_SUCCESS` | 0.5 | same |
| `SEMEN_CONCEPTION.standard` | 0.68 | `engine/livestock-ration.ts` |
| `HEAT_DETECTION.synchronized` | 1.05 | same |
| `BREEDING_WINDOWS` | cow 450 d/2.5/283; ewe 240 d/2.5/147 | `engine/livestock-breeding.ts` |
| Default cull quote | cow 600 kg×233 c/kg; sheep 80 kg×397 c/kg; condition factor 0.8 at BCS 3 | `engine/livestock-breeding.ts#defaultCullPriceCentsPerHead` |
| `FOUNDATION_BOUNDS.maxEmbryoTransfers` | 8 (global lifetime) | `engine/state/foundation-seams.ts` |

## Arithmetic (no heat stress, `semenSku='standard'`, tank 100%)

Baseline conception chance `0.68 × 1.05 = 0.714`; multiply by protocol efficacy.

Per-head NAV lift on a bought herd (head × default cull quote,
`engine/zone-observability.ts#livestockNavValueCents`):
cow ≈ **111,840 c**, sheep ≈ **25,408 c**.

| Case | Cow expected NAV delta per attempt | Sheep expected NAV delta per attempt |
|---|---|---|
| Omit (open herd) | 0 | 0 |
| `presynch` | 0.714 × 111,840 − 26,000 = **+53,854 c** | 0.714 × 25,408 − 26,000 = **−7,859 c** |
| `ovsynch` | 0.7497 × 111,840 − 32,000 = **+51,846 c** | 0.7497 × 25,408 − 32,000 = **−12,952 c** |
| `co_synch` | 0.7854 × 111,840 − 38,000 = **+49,839 c** | 0.7854 × 25,408 − 38,000 = **−18,045 c** |
| `transfer_embryo` | 0.5 × 111,840 − 250,000 = **−194,080 c** | 0.5 × 25,408 − 250,000 = **−237,296 c** |

- After a failed timed-AI conception the herd stays `open`, so a second protocol
  can be booked (one-incomplete rule is satisfied). For a cow that fits one
  retry inside 365 days (AI ≈ day 15 → gestation 283 → calving ≈ day 298;
  re-book on day 16 → calving ≈ day 313). For a ewe (147-day gestation) two
  cycles fit.
- The ET loss is structural for one season: the 250,000 c fee is 2.2× (cow) and
  9.8× (sheep) the new head's default quote value, and success is 0.5.
- Context outside the breeding loop: buying a dairy cow costs 200,000 c while
  the head is valued at 111,840 c, a −88,160 c opening NAV gap by itself.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Assisted vs omitted | Source-derived: cow positive, sheep negative per attempt | constants above | source-verified arithmetic |
| Failed + repeated | Possible and cheaper than omitting after failure (cow); one retry fits in 365 d | `scheduleSyncProtocol` one-incomplete rule; gestation math | source-verified |
| Embryo transfer | Negative expected NAV in one season | 250,000 c vs head quote | source-verified arithmetic |
| 365-day profitability | Not demonstrated | no run executed | — |
| General reference profitability | Not applicable | reference artifact is a different persona | historical |

## Notes

- The persona's stated edge (assisted conception) can be positive **only on
  cattle** at published prices; sheep sync and all embryo transfer are
  economically negative within the horizon.
- A real runtime verdict must come from a fixed-seed dispatcher run; none was
  authorised or performed here.

