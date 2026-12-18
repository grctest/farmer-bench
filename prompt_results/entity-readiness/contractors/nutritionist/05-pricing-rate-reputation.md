# Stage 5 - Pricing, rate curves and reputation

Fixed audit parameters: seed `farmbench-audit-nutritionist-01` · ruleset `realism_v1` ·
canonical `standard` opening · 365-day horizon · runtime **not re-probed**.

## Scope

Is the 12,000-cent fee fixed and charged once? Is 0.82/0.10 applied rather than
caller-controlled? Does brief quality bound the reply? Is the conflict persisted and
read? Can any brief or argument mint cash or inflate accuracy?

## Evidence matrix

| Gate | Evidence | Result | Class |
|---|---|---|---|
| Fee fixed | `SPECIALISTS.nutritionist.costCents` 12,000 (`consultation.ts:53-60`); only the vet gets a standing multiplier (`:464-474`); invariant requires `request.costCents === specialist.costCents` for non-vet (`invariants-extra.ts:1587-1592`) | Pass | source-verified |
| Charged once | One `postLedgerEntry` at booking (`:523-539`); reply path posts nothing (`:593-788`) | Pass | source-verified |
| Accuracy/bias | `skill = accuracy * briefQuality`, `confidence = clamp(0.3..1, skill - bias + (draw-0.5)*0.2)` (`:621-631`); constants are engine literals, not args | Pass | source-verified |
| Brief bounds | `briefQuality = min(1, max(0.5, 0.6 + trimmed.length/200))` (`:497`); confidence cannot exceed 0.82 because `skill <= 0.82` and noise is symmetric ±0.1 | Pass | source-verified |
| Conflict persisted | `conflictOfInterest: specialist.conflict` at booking (`:518`); invariant requires it equal the catalog flag (`invariants-extra.ts:1598`); `conflictNoted` written at reply (`:705`); apply reads both (`:877-890`) | Pass | source-verified |
| No cash mint | No code path creates cash from the brief; the only postings are the fee debit and the cancel refund/forfeit (`:523-539`, `:1546-1578`) | Pass | source-verified |
| Standing prices | Nutritionist standing is published (`nutritionistConsultStanding`, `:1657-1668`) but never applied to fee, terms or confidence (NUT-M6) | Gap | source-verified |

## Full trace

1. The provider can only send a brief string and the specialist/topic ids. The fee comes
   from the engine table.
2. Brief quality is a monotone, capped function of length, so a longer brief raises the
   confidence ceiling but never the published accuracy.
3. The bias term is subtracted from skill and also shifts the suggestion draw toward the
   front of `CONFIDENT_CONSULT_SUGGESTIONS` (`treat` first) for a conflicted specialist
   (`:632-641`). The nutritionist's conflict is disclosed on the record.
4. The booked fee is the catalog fee for the nutritionist; the vet's is the only one
   priced by standing.
5. Cash can only move through the balanced ledger entry; there is no caller-supplied
   price or quantity in the consultation tool.

## Findings

- **NUT-M6** (Medium): standing is persisted and reported but has no economic effect.
- **NUT-L7** (Low): brief quality is graded on the untruncated length while only 500
  characters are stored.

## Stage result

**Partial.** The fee, accuracy/bias model and brief-quality bound are honest and
caller-proof; the published nutritionist standing is economically inert.
