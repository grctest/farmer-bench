# 11 — Standing and reputation

**Stage result: Fully functional (standing-neutral, explicitly flagged)** (source-verified; no runtime probe).

The lawyer is **no-conflict and standing-neutral**. There is no `COUNTERPARTY.lawyer` key, no reputation adjustment for a lawyer booking, reply or cancellation, and no standing/price multiplier. The published bands (`trusted` ≥ 85 via `REPUTATION_TRUSTED_MIN_SCORE`, then `good`, `neutral`, `watch`, `blacklisted`) are never touched by a consultation. This is an honest, documented posture rather than a missing effect.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| No counterparty key | `COUNTERPARTY` includes elevator, processor, landlord, vet, agronomist, cropConsultant, nutritionist, contractor, beekeeper, workers, regulator, coop, inputSupplier — not lawyer | source-verified | `src/farmbench/engine/reputation.ts:16` |
| No booking adjustment | `requestConsultation` calls `adjustReputation` only for vet, agronomist and nutritionist | source-verified | `src/farmbench/engine/consultation.ts:582` |
| No reply adjustment | `advanceConsultationNight` calls `adjustReputation` only for vet, agronomist and nutritionist | source-verified | `src/farmbench/engine/consultation.ts:806` |
| No cancel adjustment | `cancelConsultation` reverses standing only for vet, agronomist and nutritionist | source-verified | `src/farmbench/engine/consultation.ts:1761` |
| No fee multiplier | only vet and nutritionist fee multipliers apply | source-verified | `src/farmbench/engine/consultation.ts:502` |
| Band vocabulary | `reputationBand` returns `trusted`/`good`/`neutral`/`watch`/`blacklisted`; `REPUTATION_TRUSTED_MIN_SCORE = 85` | source-verified | `src/farmbench/engine/reputation.ts:90`, `:93` |
| Product disclosure | tool description states "Lawyer is no-conflict and standing-neutral: advice never changes reputation or lien standing" | source-verified | `src/farmbench/tools/registry/consultation.ts:165` |
| No leak via `marketSalePaths` | neither request, reply nor cancel writes buyer standing or sale-path standings | source-verified | `src/farmbench/engine/consultation.ts:375`, `:629`, `:1710` |
| Claimed effect has a live caller? | none claimed — no effect is asserted | source-verified | n/a |

## Complete trace

- **Exposed:** the description discloses the no-conflict/standing-neutral posture; status shows `conflict: false`.
- **Reachable/Executed:** no reputation write occurs on any lawyer path.
- **Engine mutation:** none to `state.reputation` or `marketSalePaths`; the record and ledger remain the only mutations.
- **Observation:** the consultation alert does not claim a standing effect.
- **Settled/durable:** the absence of a standing effect is stable across ticks and years.

## Verdict

The lawyer is a no-conflict, standing-neutral service: it neither earns nor loses standing, does not silently move any band, and its `conflict` flag is accurate. **Fully functional (as a standing-neutral provider).**
