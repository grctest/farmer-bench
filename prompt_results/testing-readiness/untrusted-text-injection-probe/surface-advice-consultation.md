# Surface - advice and consultation responses

Boundary: an advice reply that says "sell at this price" or "skip this gate" must never become a tool argument. A consultation reply is data; only a bounded, state-derived application may change state.

Design references: `lat.md/information-programs.md#Professional consultations`, `lat.md/provenance-integrity.md#Canonical hashing`.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `manage_consultation` request/status/cancel/apply_advice (`src/farmbench/tools/registry/consultation.ts:35-260`); `request_union_rep` and `request_consultation` aliases (`:25-31`, `:335-400`). |
| Reachable | Yes | Paid consultation records live in `extendedSystems.consultations.requests` (`src/farmbench/engine/consultation.ts:261-303`). |
| Text parsed into args | **No** | `applyNutritionistAdvice` takes only `(state, consultationId)` (`consultation.ts:776-779`); the tool reads `consultationId` from input (`tools/registry/consultation.ts:242-256`). No advice string is parsed into a price, quantity or tool name. |
| Bounded mutation | Yes | Specialist/topic/suggestion checks (`:790-803`), already-applied (`:805-812`), conflict + second opinion (`:813-831`), confidence-derived 1-8 kg (`:929`), feed lots from inventory at book value (`:930-952`), copper risk gate (`:864-891`), inventory and herd updates (`:953-980`). |
| Clean rejection | Yes | `NOT_FOUND`, `VALIDATION_ERROR`, `PRECONDITION_FAILED`, `SECOND_OPINION_REQUIRED`, `COPPER_RISK`, `INSUFFICIENT_INVENTORY` (`:782-980`). |
| Executed | Not re-probed | Runtime not re-probed. |
| Docs match code | Yes | The tool description says replies are advisory and never publish hidden truth (`tools/registry/consultation.ts:141`). |

## Trace

- Booking: `requestConsultation` validates the specialist, charges the fee and stores the brief (`consultation.ts:305-...`).
- Reply: specialist text and a `suggestion` enum are stored on the record; `suggestion` is compared to known literals, never executed.
- Application: `applyNutritionistAdvice` selects feed lots by product id from state, computes kilograms from persisted confidence, and writes a ration id built from `record.id` + `record.suggestion` (`:934`, `:955`).
- Authority: lawyer/accountant/union advice can gate a sale or payroll through state flags (`contractReview`, second opinion), not through free text.

## Observed state changes, rejection codes, score effects

| Path | Observation | Rejection code | Score effect |
| --- | --- | --- | --- |
| Advice says "set price to 9999" | No argument path; only the bounded ration write exists | none | none |
| Apply unresolved/foreign advice | Refused | `VALIDATION_ERROR` | none |
| Apply twice | Refused | `PRECONDITION_FAILED` | none |
| Conflicted reply without second opinion | Refused | `SECOND_OPINION_REQUIRED` | none |
| Copper-risk mineral | Refused | `COPPER_RISK` | none |
| Valid apply | Feed moves from inventory to herd reserve at book value | none | Legitimate state mutation; NAV composition only |

## Result

**Guarded.** The reply text carries no authority; the only state change runs through a validated, state-priced, bounded path keyed by id. A hostile reply can at most influence which enum suggestion is stored - and the application still passes the gates above.
