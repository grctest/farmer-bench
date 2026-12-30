# Stage 11 — Standing and reputation

## Question

Does buying advice move buyer or counterparty standing through
`COUNTERPARTY` / `counterpartyKind`? If the relationship is standing-neutral,
flag it explicitly. Is buyer-reputation guidance read from real standing
bands, and does any claimed effect have a live caller?

## Result

Gate **Executed: standing-neutral by design** (flagged explicitly). Evidence
class: `source-verified`.

### Standing neutrality, flagged explicitly

- `COUNTERPARTY` (`src/farmbench/engine/reputation.ts`) lists elevator,
  elevatorStaff, processor, landlord, vet, agronomist, cropConsultant,
  nutritionist, contractor, beekeeper, workers, regulator, coop,
  coopContract, inputSupplier. **There is no analyst / market_analyst key.**
- `counterpartyKind` (`src/farmbench/engine/negotiation.ts`) maps co-op,
  NPC farm, buyer, supplier, landlord keys; it has no analyst branch.
- Buying advice never calls a reputation writer: the handler only writes the
  ledger, cash, owner-hours and `infoNetwork`. The committed tests `MA-05`
  assert `reputationReport` is byte-identical before and after a
  `buyer_reputation` purchase and that no `analyst` counterparty id exists.
- Every advice response carries `standingEffect: 'none'`; delivered signals
  also store `standingEffect: 'none'`.
- The tool description states: "Buying advice is standing-neutral: it never
  moves buyer or counterparty reputation; topic=buyer_reputation reports an
  existing standing band without mutating it."

**Flag:** the analyst relationship is standing-neutral. There is no
analyst-specific counterparty standing, trust track-record, or fee discount
that improves with repeat purchases. The only repeat-buy economic benefit is
the unrelated `market_news` subscription and the general knowledge-flag system
(other tools).

### Buyer-reputation guidance is grounded in real standing bands

- `adviceTopicTruth(state, 'buyer_reputation')` reads `reputationReport(state)`
  (persisted `state.reputation` counterparties) and reports the score plus
  `standingBand: reputationBand(score)`.
- `reputationBand` uses the canonical thresholds (`REPUTATION_TRUSTED_MIN_SCORE`
  = 85, 65, 35, 15).
- The same standing is what actually prices sales via
  `getBuyerStanding` / `reputationPriceMultiplier`, so the guidance is
  consistent with the settlement authority. However, the guidance has **no**
  live effect on settlement (stage 2): it cannot override a channel price and
  is not consumed by any sale or contract tool.

### Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Counterparty standing moved by advice | no writer in handler; `COUNTERPARTY` has no analyst | source-verified | standing-neutral (flagged) |
| `counterpartyKind` has an analyst branch | none | source-verified | n/a |
| `standingEffect: 'none'` published | purchase response, delivered signal | source-verified | pass |
| Buyer-reputation read uses real bands | `reputationReport` + `reputationBand` | source-verified | pass |
| Claimed effect has a live caller | no consumer of `buyer_reputation` signal | source-verified | **fail (F4)** |

## Trace record

- Public tools: `get_advice`, `get_reputation` / `get_market_standing` (the
  true standing reader).
- Handler: `infoAdviceToolEntries`.
- Engine mutation: none on `state.reputation`.
- Observation: `standingBand` echoed on the read/signal.
- Evidence: `source-verified`; no runtime probe.

## Status

Standing-neutral and flagged; the buyer-reputation guidance is real but
advisory only.

