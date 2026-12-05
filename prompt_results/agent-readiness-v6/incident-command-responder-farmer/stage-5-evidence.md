# Stage 5 — Evidence (`scoreEventResponse` advisory status)

**Verdict: the numeric score is advisory and severity-scaled, not a response
grade; real consequences live in ledger/state (stages 3–4), which the tool
discloses only on the manual path (INC-05, Low).**

## Evidence matrix

| §3 gate | Evidence (source-verified) | Symbol / file |
|---|---|---|
| Exposed | Score attached in `respond_to_incident` result only when severity is known (linked event) | `tools/registry/emergency-response.ts:66-93` |
| Reachable | Manual incidents (no `eventId`) → `responseBasis: 'ADVISORY_ONLY'`, no score; linked incidents → `responseScore`, `responseBasis: 'event'` | `:89-91` |
| Executed | `scoreEventResponse` is pure: base by severity (high 1 / medium 0.6 / low 0.3); mitigated→base, monitored→base×0.6, none→base×0.4 (warning) or base, ignored→0; resolved/watch→base | `engine/events.ts:1376-1393` |
| Effective | **None by itself:** no ledger, NAV, or state write in `scoreEventResponse` or its call site (call site only reads `linked.severity`/`eventStage`) | `events.ts:1376-1393`, registry `:66-93` |
| Observable | Observation publishes a *different* `responseScore`: `round(done/total×100)` per incident (`observe-views.ts:1645-1647`) | as listed |
| Settled/durable | Score is recomputed per call, not persisted; incident progress (the real evidence) persists | `emergency-response.ts:302-318` |
| Repeatable | Deterministic per (severity, stage, contained?) — same inputs, same score | `events.ts:1380-1392` |

## Complete trace

`respond_to_incident` → `respondToIncident` (real effects, stage 3) →
registry looks up `result.data.eventId` in `state.events` (`:66-71`) →
`severity = linked?.severity ?? result.data.severity` → if defined,
`scoreEventResponse({severity, stage: linked ? eventStage(linked, ticks) :
'active'}, contained ? 'mitigated' : 'monitored')` (`:72-83`) → result gains
`{responseScore, responseBasis:'event'}`; else `{responseBasis:'ADVISORY_ONLY'}`
(`:87-92`). No other caller of `scoreEventResponse` exists in `src/farmbench`
(grep-verified: definition `events.ts:1376`, registry import/use only).

Semantics problems (source-verified, INC-05):

1. The score scales with **event severity**, not response quality: a fully
   mitigated low event scores 0.3, a monitored high event 0.6. An agent
   optimizing the number is optimizing which incidents it *has linked*, not
   how well it responded.
2. `'monitored'` is passed for *any* non-contained action, including the
   first cheap action on day one — there is no speed/timeliness input, so a
   last-minute containment and an instant containment score identically
   (`base`) once contained.
3. Two live definitions share the name `responseScore`: this 0–1
   severity-scaled value in the tool result, and the 0–100 completion
   percentage in `observe-views` incidents (`:1646`). Same field name,
   different units and meaning.

Honest-disclosure credit: the manual path labels `ADVISORY_ONLY`; the linked
path's `responseBasis:'event'` does not carry that warning even though the
score still writes nothing. The real evidence an auditor/agent should use is
the ledger (`Incident response:` / `Unmitigated incident loss:` postings),
`actions[]` records, and `containmentPct` — all present (stages 3–4).

`activeHazardCount` (`events.ts:1395-1424`, new symbol in prompt notes)
counts distinct active events/campaign steps for compound-factor purposes;
the observation view instead sums active events + uncontained incidents
inline (`observe-views.ts:1612-1614`), double-counting auto-opened incidents
derived from those same events. Disclosure-only; noted under INC-05.
