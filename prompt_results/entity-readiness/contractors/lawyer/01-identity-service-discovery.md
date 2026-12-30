# 01 — Identity, service ID and discovery

**Stage result: Fully functional** (source-verified; no runtime probe).

The `lawyer` is a first-class specialist entry with the exact published identity, is exposed once through the single consultation tool (plus the documented request-only alias that delegates to the same handler), and its fee, lag, topic, accuracy, bias and conflict posture are readable before any charge is incurred. The identity persists across ticks and the year boundary because it is stored by value in `extendedSystems.consultations.requests` as a `specialistId` string.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| `SPECIALISTS.lawyer` identity | label `Lawyer`, `costCents` 30,000, `lagDays` 6, `accuracy` 0.84, `bias` 0.03, `conflict` false | source-verified | `src/farmbench/engine/consultation.ts:75` (`SPECIALISTS`) |
| Longest reply lag | 6 is the maximum of vet 2 / agronomist 3 / nutritionist 2 / accountant 5 / lawyer 6 / union_rep 1 | source-verified | `src/farmbench/engine/consultation.ts:42` |
| Topic bound | `SPECIALIST_TOPICS.lawyer` is exactly `['contract']`; topic `contract` is in `CONSULT_TOPICS` | source-verified | `src/farmbench/engine/consultation.ts:152`, `:168` |
| Single registry entry | `consultationToolEntries` registers `manage_consultation` exactly once at order 92.6; `TOOL_REGISTRY` throws on duplicate tool names | source-verified | `src/farmbench/tools/registry/consultation.ts:59`, `src/farmbench/tools/registry.ts:950` |
| Request-only alias | `request_consultation` is an `ALIAS_TOOL_ENTRIES` entry that delegates to `manage_consultation` with `action:'request'`; it is not a second dispatcher or ledger path | source-verified | `src/farmbench/tools/registry/consultation.ts:32`, `:497`; `src/farmbench/tools/registry.ts:987` |
| Provider visibility | `providerVisibleTools()` returns admitted `TOOL_REGISTRY` entries plus aliases; `exportToolSchemas()` maps `providerVisibleTools()` | source-verified | `src/farmbench/tools/registry.ts:1006`, `:1208` |
| Phase eligibility | tool `phase` is `M/A/E`; `isToolAvailableInPhase` rejects night | source-verified | `src/farmbench/tools/registry/consultation.ts:66`; `src/farmbench/tools/registry-types.ts:152`; `src/farmbench/runner/dispatcher.ts:1218` |
| State availability predicate | none — the tool has no `available`, `prerequisite` or capacity gate; always offered in M/A/E | source-verified | `src/farmbench/tools/registry.ts:1092` |
| Schema parity | closed object with `action|verb`, `specialistId|specialist_id`, `topic|subject`, `brief|question`, `requestKey|key`; action-scoped `request` requires the specialist/topic/brief alternatives | source-verified | `src/farmbench/tools/registry/consultation.ts:70`; `src/farmbench/tools/registry.ts:641` |
| Fee/lag discoverability before commit | `manage_consultation action=status` publishes the full array of `{id,label,costCents,lagDays,accuracy,bias,conflict,topics}` per specialist, plus the tool description | source-verified | `src/farmbench/tools/registry/consultation.ts:226` |
| ID uniqueness/durability | request id is `CONSULT-<year>-<day>-<suffix>` with a collision loop over retained ids; record is stored in persisted state | source-verified | `src/farmbench/engine/consultation.ts:539` |
| No shadow/placeholder | `isAgentAdmitted` rejects `placeholder`/`agentSafe:false`; neither tool is a placeholder | source-verified | `src/farmbench/tools/registry.ts:1000` |

## Complete trace

1. **Exposed.** Public tools: `manage_consultation` (domain `observe`, action `manage_consultation`, phase `M/A/E`), exported schema keyed on `action`/`verb`, and the alias `request_consultation` which forwards `{...args, action:'request'}` to the same canonical `invoke`. The status handler returns `specialists[]` from `Object.entries(SPECIALISTS)`, so the lawyer's 30,000¢ fee, 6-day lag, 0.84 accuracy, 0.03 bias, `conflict:false` and `topics:['contract']` are all disclosed in one call before booking.
2. **Reachable.** No prerequisite, capacity, certification, inventory or opening-state gate exists. `availableToolsForState` admits the tool in morning/afternoon/evening for every farm state. Only the dispatcher phase lock (night) can refuse it.
3. **Executed.** `invokeTool` → `findTool` resolves alias → `validateToolArgs(normalizeToolArgKeys(args))` validates the accepted aliases → handler switch → `requestConsultation(state, specialistId, topic, brief, state.clock, requestKey)`.
4. **Engine mutation.** `requestConsultation` validates `isSpecialistId`, topic membership, `SPECIALIST_TOPICS`, brief length, `requestKey` uniqueness and duplicate-brief window, then appends one `ConsultationRecord` to `state.extendedSystems.consultations.requests`, and posts the fee to the ledger.
5. **Scheduler/Night caller.** `advanceConsultationNight` is called only from `finance-system` on Night (`src/farmbench/engine/finance-system.ts:182`), resolving the reply once the clock reaches the arrival absolute day.
6. **Persisted state and invariants.** Record fields: `{id, specialistId:'lawyer', topic:'contract', brief, costCents:30000, requestedYearIndex/day, arrivalYearIndex/day, briefQuality, conflictOfInterest:false, requestKey?, expiresYearIndex/day, confidence?, suggestion?, contractReview?}`. `assertConsultationState` checks the cap, unique ids, catalog-exact fee (`costCents === SPECIALISTS.lawyer.costCents` for non-standing-priced specialists), brief bounds, topic id, arrival/expiry date validity and verdict vocabulary.
7. **Observation/alert.** `consultationAlerts` emits `consult:<id>` (pending, with `arrivalDay`, `costCents`, `briefQuality`, budgets) and `consult:<id>:advice` (ready) or `:expired` (stale); `buildObservationTail` merges them into the observation. The published `adviceSources` array covers `PUBLISHED_ADVICE_SOURCES` (neighbour, extension, consultant, vet, lender, dealer, analyst, weather), **not** `SPECIALISTS` — so the lawyer's lag/accuracy are discovered via `manage_consultation status`, not via the observation.
8. **Ledger/NAV.** One balanced posting `{professional_fees: debit 30000, cash: credit 30000}`; `finance.cashCents` is recomputed from the ledger. No NAV-specific write.
9. **Year boundary.** `specialistId` is a plain string in a persisted record; the id prefix includes `yearIndex`; nothing in the tick or year-rollover path deletes it. `MAX_CONSULTATIONS` retention pruning only drops resolved records on pressure and never resolves or renames an id.

## Verdict

Identity and discovery are complete: exactly the published identity, exposed once per handler, discoverable before purchase, reachable in every state and durable across the year boundary.
