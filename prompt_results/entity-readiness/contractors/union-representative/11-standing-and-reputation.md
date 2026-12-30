# 11 — Standing and reputation

## Scope

Verify whether using the union rep moves any buyer/lender standing or
reputation band; if standing-neutral, flag it explicitly; check that
STRONG/STABLE/WATCH/RESTRICTED bands are not silently moved by a labour
consultation and that any claimed effect has a live caller.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| Union counterparty exists | **No** — `COUNTERPARTY` has no `union` key | source-verified | `src/farmbench/engine/reputation.ts:16-40` |
| Booking adjusts reputation | no `adjustReputation` for `union_rep` in `requestConsultation` | source-verified | `src/farmbench/engine/consultation.ts:579-616` |
| Reply adjusts reputation | no delta branch for `union_rep` in `advanceConsultationNight` | source-verified | `src/farmbench/engine/consultation.ts:805-825` |
| Cancel reverses standing | no reversal (nothing granted) | source-verified | `src/farmbench/engine/consultation.ts:1772-1810` |
| Bands (STRONG/STABLE/WATCH/RESTRICTED) touched | no; `reputationBand` is only consulted for vet/nutritionist/agronomist standing readouts | source-verified | `src/farmbench/engine/consultation.ts:493-507`, `:1830-1865` |
| Standing-priced fee | not for union_rep (`feeMultiplier: 1`) | source-verified | `src/farmbench/engine/consultation.ts:493-507` |
| Any claimed effect with a live caller | no reputation claim in union docs; only `unionRepLabourBlock` gate | source-verified | `consultation.ts:1430-1500` |
| Indirect reputation via money | none — no buyer/lender standing keys read cash | source-verified | `reputation.ts` |

## Complete trace

- **Exposed:** no union standing readout exists in `manage_consultation status`
  (it publishes `vetStanding`, `cropConsultantStanding`,
  `nutritionistStanding` only).
- **Reachable:** n/a.
- **Executed:** `requestConsultation` only calls `adjustReputation` for
  `vet`, `agronomist` (and `cropConsultant`) and `nutritionist`.
- **Effective:** booking or cancelling a union consult leaves every
  `reputation` score and band byte-identical.
- **Observable:** a union-reply `seek_second_opinion` moves no reputation; no
  band transitions.

## Explicit flag

**The union representative is standing-neutral.** No buyer, lender, worker or
counterparty reputation score or band moves on booking, resolving, cancelling
or relying on a union-rep consultation. This is a deliberate design gap in the
doc claims only if a strategy expects union engagement to build a labour
reputation; in code it is consistent (no union counterparty exists).

## Verdict

**Fully functional (standing-neutral)** (source-verified; not runtime-probed).

## Findings

- None. (If the design intends union engagement to affect worker morale or
  standing, that consumer does not exist; this is reconcilable with URN-02.)
