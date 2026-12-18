# Stage 11 - Standing and reputation

**Stage question (section 3.11):** verify whether using the rep moves any buyer/lender standing or reputation band; if it is standing-neutral, flag that explicitly. Check that STRONG/STABLE/WATCH/RESTRICTED bands are not silently moved by a labour consultation and that any claimed effect has a live caller.

**Fixed context:** seed `contractors-union-representative`; ruleset `realism_v1`; opening `buildStartingState(loadCatalogBundle())`; horizon 365 days. Source-only; runtime **not re-probed**.

## Evidence matrix

| Gate | Check | Evidence | Class |
|---|---|---|---|
| Effective | Booking moves reputation | **No.** `requestConsultation` adjusts reputation only for vet, agronomist and nutritionist (`consultation.ts` :548-580) | source-verified |
| Effective | Reply moves reputation | **No.** `advanceConsultationNight` maps deltas only for vet/agronomist/nutritionist (:761-786) | source-verified |
| Effective | Cancel moves reputation | **No.** `cancelConsultation` reverses only vet/agronomist/nutritionist (:1605-1639) | source-verified |
| Effective | A union counterparty exists | **No.** `COUNTERPARTY` has no union/labour key (`reputation.ts` :16-40) | source-verified |
| Effective | Standing bands moved | `reputationBand` reads a 0..100 score against published thresholds (`reputation.ts` :92-100); with no adjust call for union, the union path cannot change a band | source-verified |
| Effective | Financial standing moved | Only indirectly: the 5,000c cash out could shift working-capital/covenant metrics (`lender.ts#checkLenderCovenants`), but no union-specific standing writer exists | source-verified |
| Observable | Standing-neutral is disclosed | **No.** The union tool description and `lat.md/information-programs.md` do not say the engagement is standing-neutral; no status readout publishes union standing (there is none) | source-verified |

## Complete trace

- **Public tool:** `consult_union_rep`, `manage_consultation`.
- **Handler:** `requestConsultation`, `advanceConsultationNight`, `cancelConsultation`.
- **Engine mutation:** no `reputation` write on the union path.
- **Night caller:** `finance-system.ts` :184.
- **Persisted state/invariants:** `assertCommunityState`/reputation invariants (`invariants-community.ts`), reached from `invariants.ts`.
- **Observation/alert:** no union standing readout; `manage_consultation status` publishes vet/crop/nutritionist standing only (`registry/consultation.ts` :250-252).
- **Ledger/NAV:** fee only.
- **Symbols:** `COUNTERPARTY`, `adjustReputation`, `reputationBand`, `getReputationScore`.

## Reality vs intent

The engagement is **standing-neutral**, explicitly and consistently: no booking, reply, cancel or retention path adjusts any counterparty score, and there is no union counterparty to adjust. The reputation bands (trusted/good/neutral/watch/blacklisted) and the financial standing bands are untouched by the consultation itself. This is not disclosed to the agent anywhere. For a labour-relations specialist that is a modelling choice worth stating: the farm's relationship with organised labour is invisible, so "union advice" has no social or standing consequence - neither positive nor negative.

## Findings

- **UR-12 (Low)** - standing-neutrality (and the absent union counterparty/conflict posture) is undocumented.

## Stage verdict

**Pass with an explicit neutrality flag.** The union consultation is standing-neutral; the neutrality is not documented.
