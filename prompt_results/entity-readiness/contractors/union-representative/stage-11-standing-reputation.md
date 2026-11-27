# Stage 11 — Standing and reputation

**Stage verdict: Fully functional as standing-neutral (explicitly flagged).**
No consultation path moves buyer/lender standing or reputation bands.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `requestConsultation` writes no community/reputation/lender state | `src/farmbench/engine/consultation.ts:246-274` | source-verified |
| `advanceConsultationNight` writes no standing state | `consultation.ts:298-344` | source-verified |
| Letter `consult_union_rep` dispatch calls only `requestConsultation` | `src/farmbench/tools/registry/letters.ts:44-53` | source-verified |
| Standing/reputation writers live in separate modules with no consultation caller | `src/farmbench/engine/reputation.ts#adjustReputation`, `community.ts#adjustNeighbourStanding`, `buyer-standing.ts#getBuyerStanding`, `credit.ts#applyRatingEvent` (call scan) | source-verified |
| STRONG/STABLE/WATCH/RESTRICTED bands are not moved by a labour consultation | source-verified absence of any writer reachable from consultation paths | source-verified |
| Design intent: standing is earned through sale behavior and complaints | `lat.md/community-welfare.md:19-23`; `lat.md/finance.md:23` | committed-artifact |

## Full trace

- **Public tool/action + exact schema.** No standing-related field is admitted
  by `manage_consultation` or by the `consult_union_rep` letter route.
- **Registration / availability predicate.** Not applicable; no standing gate
  exists on the consultation tool.
- **Handler.** `registry/consultation.ts:27-87`; `registry/letters.ts:44-53`.
- **Engine mutation.** Only the consultation seam, ledger, cash, notices. No
  call to `adjustReputation`, `adjustNeighbourStanding`, `applyRatingEvent`,
  `recordSaleReputation`, or `creditProductAvailable` state.
- **Scheduler / Night caller.** `finance-system.ts:139` →
  `advanceConsultationNight`, which emits only `CONSULT_REPLY_READY` notices
  (`consultation.ts:335-342`).
- **Persisted state + invariants.** No standing field is written, so no
  cross-invariant effect; `assertCommunity`/`assertReputation`
  (`invariants.ts:130-131`) remain unaffected by a consultation.
- **Observation / alert.** No standing readout changes after a union-rep
  engagement. `manage_mail status` and `get_owner_status` expose unrelated
  standing values.
- **Ledger / NAV settlement.** The engagement has no standing-driven price or
  terms adjustment; its only settlement effect is the fee debit (stage 10).
- **Exact source symbols.** `requestConsultation` (`consultation.ts:183`),
  `advanceConsultationNight` (`consultation.ts:282`), `adjustReputation`
  (`reputation.ts`), `adjustNeighbourStanding` (`community.ts`),
  `applyRatingEvent` (`credit.ts`).

## Findings referenced

None requiring a fix — the absence of a standing effect is **explicitly
verified**, not a defect: the prompt asks that standing-neutrality be flagged,
and it is. If a future design wants union representation to affect lender or
buyer terms, that would be a new mechanic with a new live caller, not a repair
of existing behavior.
