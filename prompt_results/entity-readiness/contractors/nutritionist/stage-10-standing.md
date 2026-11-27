# Stage 10 — Standing and reputation consequences

**Verdict: not functional.** Counterparty reputation is persisted and read throughout the engine, but the consultation path neither reads nor updates it, and `COUNTERPARTY` has no nutritionist key. The conflict flag is durable and observable through the status tool, but reliability is applied to a confidence scalar with no standing effect.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| Counterparty standing is persisted state read and updated by the consultation | No `reputation` import or `adjustReputation` call in `src/farmbench/engine/consultation.ts` (imports at `:9-13`); no consult branch in reputation callers | source-verified | Effective | Fail (NUT-004) |
| `COUNTERPARTY` covers the specialist | `src/farmbench/engine/reputation.ts:18-28` — keys: elevator, processor, landlord, vet, contractor, workers, regulator, coop, input_supplier; no nutritionist | source-verified | Exposed | Fail |
| Reliability 0.82 / bias 0.10 applied consistently | `consultation.ts:36-39,299,307-315`; no reputation multiplier applied (`reputation.ts:61-69` unused here) | source-verified | Effective | Partial |
| Conflict flag durable and observable, not caller-supplied | Written from catalog (`consultation.ts:244`), read by resolver (`:320`), status (`tools/registry/consultation.ts:79`), invariant does not verify against catalog (`invariants-extra.ts:1026-1039`, NUT-007) | source-verified | Observable / Settled | Pass (path), Partial (invariant) |
| `consult.reliability` stream reflects recorded accuracy | `uniform(seed,'consult.reliability',clock.day,'reply:'+id,0)` (`consultation.ts:300-306`); stream published (`core/rng.ts:81`) | source-verified | Effective | Pass (draw), Fail (no downstream effect) |
| Second-opinion path exists when conflict disclosed | None for `nutrition` topic (`consultation.ts:99-108`; only crop consumer at `tools/registry/field-work-resistance.ts:140-153`) | source-verified | Observable+recoverable | Fail (NUT-002) |

## Full trace

- **Public tool / action + exact schema.** `manage_consultation` status returns `conflictOfInterest`, `confidence`, `suggestion` (`tools/registry/consultation.ts:64-83`) but no standing/reputation fields. Request schema has no `counterpartyId` argument.
- **Registration / availability predicate.** Single M/A/E entry (`tools/registry.ts:130`); no reputation-based availability gate (`tools/registry.ts:498-517`).
- **Handler.** `requestConsultation` imports only rng/clock/info-state/ledger/state types (`consultation.ts:9-13`); no reputation module in the handler or engine path.
- **Engine mutation.** Consultation writes `extendedSystems.consultations`, ledger and cash (`consultation.ts:263-274`); Night writes confidence/suggestion and notices (`:331-344`). `adjustReputation` (`reputation.ts` export) is never called on this path.
- **Scheduler / Night caller.** `finance-system.ts:139` Night pass; no reputation Night pass tied to consultations (`finance-system.ts:112-143` lists passes).
- **Persisted state + invariants.** `assertConsultationState` (`invariants-extra.ts:1006-1044`) validates structural fields but not standing. Community/reputation invariants are separate (`lat.md/invariants.md:23`, committed-artifact; `invariants-community.ts`).
- **Observation / alert.** Standing readouts exist via other tools (`get_reputation`-style surfaces documented in `lat.md/community-welfare.md`, committed-artifact), but no consult alert names them (`consultation.ts:354-367`).
- **Ledger / NAV settlement.** Reputation is explicitly not valued into NAV (`reputation.ts:7`, source comment); the consult fee affects cash only (`stage 9`).
- **Exact source symbols / evidence class.** Source-verified. The expectation that consultations affect standing comes from the audit prompt, not from current design docs (`lat.md/information-programs.md:53-55`, committed-artifact) — recorded as a gap, not a regression.
- **Runtime status.** Not re-probed.

## Gaps

- NUT-004 (High): add a `COUNTERPARTY.nutritionist` (or `specialist`) key and an `adjustReputation` call on booking / response, with an invariant and status readout.
- NUT-002 (Critical): conflict disclosure recommends an unavailable second opinion.
