# Stage 1 — Booking

**Persona intent.** With cash and a real question, book any of the six specialists through the
public tool surface; the published fee/lag/accuracy is the only price, and a caller cannot forge
a fee or a reply.

**Evidence basis.** chosen seed `farmer-bench-111-second-opinion` (not consumed); rulesetId
`realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks. No dispatcher probe was run.

**Stage verdict: Fully functional.** All seven applicable gates pass on source evidence: the tool
is provider-visible with a closed schema, phase-admitted, state-reachable, posts a single
state-derived ledger fee, persists a bounded record, is invariant-checked, is observed, and is
annual-budgeted.

## Gate classification

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass | `manage_consultation` (order 92.6), `request_consultation` alias (92.61), `consult_union_rep` (92.65) are in `providerVisibleTools()` (`tools/registry.ts:968-970`) with closed schemas. |
| Reachable | Pass | Phase `M/A/E`, no prerequisite; standard opening has 10,000,000 cents (`scenario.ts:82`) and a layer herd (`scenario.ts:223-237`), so every specialist/topic pair is bookable from day 1. |
| Executed | Pass | `requestConsultation` charges `SPECIALISTS[id].costCents`, grades the brief, stamps arrival via `addInfoDays`, and posts a `professional_fees`/`cash` ledger pair (`consultation.ts:367-586`). |
| Effective | Pass | Fee/reply/brief-quality are state-derived; no caller argument enters them. |
| Observable and recoverable | Pass | `manage_consultation action=status` publishes fees, lags, accuracy, bias, conflicts, topics, budgets and every request; `cancel` refunds before arrival. |
| Settled and durable | Pass | One ledger posting per booking; cash set from `accountBalanceCents`; record persisted under `extendedSystems.consultations.requests`; `assertConsultationState` runs in `invariants.ts:198`. |
| Repeatable and economical | Pass | 24/year global cap, 6/specialist/year, 12-char brief floor, 24 retained records, 90-day expiry; caps reset by `requestedYearIndex`. |

## Evidence matrix

| Function | Public tool/action & schema | Registration / availability | Handler | Engine mutation | Night/scheduler caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Book any specialist | `manage_consultation` `action=request` with `specialistId`/`specialist_id`, `topic`/`subject`, `brief`/`question`; closed object schema (`additionalProperties:false`), `allOf` requires action-or-verb and, for `request`, specialist + topic + brief | `consultationToolEntries`, order 92.6, domain `observe`, phase `M/A/E`, no prerequisite; `TOOL_REGISTRY` wraps declared schema with `aliasExpandedSchema` | `invoke` switch `case 'request'` reads only specialist/topic/brief/requestKey and calls `requestConsultation(state, …, state.clock, …)` | posts one ledger pair, derives cash, appends `ConsultationRecord`, adjusts vet/agronomist/nutritionist standing, sets reply day | reply resolution at Night (`finance-system.ts:184`) | `extendedSystems.consultations.requests`; `assertConsultationState` (`invariants-extra.ts:1565-1648`) | `manage_consultation action=status` result + `consultationAlerts` pending card (`consultation.ts:1463-1480`) | `professional_fees` debit / `cash` credit once; NAV holds via cash (`scoring.ts:1032`, no consultation bucket) | `tools/registry/consultation.ts:59-210`; `engine/consultation.ts:367-586` | source-verified |
| Published fee/lag/accuracy | `status` returns `specialists[]` = `{id,label,costCents,lagDays,accuracy,bias,conflict,topics}` | same | `SPECIALISTS` table | fee = `Math.max(1, round(costCents × feeMultiplier))`; vet multiplier from `reputationServiceFeeMultiplier(getReputationScore(vet))` | n/a | catalog constant; `assertConsultationState` checks fee within ±10% for vet, exact for others | `status.specialists`, alerts carry `costCents` | fee is the only cash effect at booking | `engine/consultation.ts:36-85, 463-474`; `engine/reputation.ts:90-100` (`REPUTATION_TRUSTED_MIN_SCORE` drives the band) | source-verified |
| Alias name | `request_consultation` (alias of `manage_consultation`, action forced to `request`) | `consultationAliasToolEntries` order 92.61 → `ALIAS_TOOL_ENTRIES` → `providerVisibleTools()` and `availableToolsForState()` (`registry.ts:947-955, 1082-1087`) | delegates to canonical `invoke` with `{...args, action:'request'}` | identical to canonical | same | same | same | same | `tools/registry/consultation.ts:415-444`; `tools/registry.ts:933-970` | source-verified |
| Direct union-rep booking | `consult_union_rep` with `brief`\|`question`, `requestKey`/`key`/`letterId` | `consultationToolEntries`, order 92.65, phase `M/A/E` | calls `requestConsultation(state,'union_rep','labour',…)` | same as booking; 5,000c, 1-day lag | same | same record shape | same | same | `tools/registry/consultation.ts:358-412` | source-verified |
| Scope/quality gates | `topic` must be in `CONSULT_TOPICS` and in `SPECIALIST_TOPICS[id]`; `health` needs a herd; brief ≥ `MIN_BRIEF_CHARS` | handler-side, after schema validation | `VALIDATION_ERROR` on any violation, no state change | none on rejection | n/a | invariant re-checks topic ids, brief length, briefQuality 0.5–1 | rejection result names the failing field | no fee posted on rejection | `engine/consultation.ts:383-415, 144-169`; `invariants-extra.ts:1596-1605` | source-verified |
| Duplicate / caps | `requestKey` dedupe, identical brief within 90 days, 24/year, 6/specialist/year, 24 retained | handler-side | `DUPLICATE_CONSULT` / `RECORD_CAP_EXCEEDED` before any ledger write | none on rejection | n/a | `consultationsForYear`, `pruneResolvedForRetention`, invariant grouped cap | `status` publishes `requestsUsed`, `perSpecialistUsed`, lifetime counts | no fee on rejection | `engine/consultation.ts:416-462, 499-502`; `invariants-extra.ts:1575-1577, 1641-1647` | source-verified |
| Caller-forged fee/reply | no `feeCents`/`confidence`/`suggestion` property in the closed schema; `validateToolArgs` enforces `validationInputSchema = aliasExpandedSchema(inputSchema)` | `runner/tool-validation.ts:252-319`; `tools/registry.ts:868-874` | handler reads no price/confidence argument; `requestConsultation` signature has no fee parameter | n/a | n/a | n/a | n/a | n/a | `tools/registry/consultation.ts:67-86`; `engine/consultation.ts:367-374`; `tools/registry.ts:873` | source-verified |

## Trace details

1. **Provider surface.** `TOOL_REGISTRY` is assembled at `tools/registry.ts:844-905`; a declared
   schema is canonicalized and `validationInputSchema` is the alias-expanded form of that same
   schema (`:868-874`), so unknown fee/reply keys are rejected at validation, not merely ignored.
   `normalizeToolArgKeys` (`tools/registry-types.ts:354`) mirrors snake_case into camelCase without
   deleting the original, which is why `specialist_id`, `second_id` aliases work.
2. **Dispatcher admission.** `invokeToolCore` (`runner/dispatcher.ts:1084+`) checks round budget,
   serializability, 64 KiB args, a canonical-hash failure key with three-strike lock, `findTool`,
   `isAgentAdmitted`, phase, external-labor/dry-run flags, prerequisites, then `validateToolArgs`.
   The consultation tool is admitted in M/A/E and has no prerequisite.
3. **Fee authority.** Fee is `SPECIALISTS[id].costCents` times a vet-only standing multiplier
   (`consultation.ts:463-474`). `requestConsultation` accepts no fee argument; the tool schema
   exposes no fee property; the invariant bounds the stored fee to the published table
   (`invariants-extra.ts:1587-1592`). A caller-forged fee cannot be admitted.
4. **Brief grading.** `briefQuality = clamp(0.6 + len/200, 0.5, 1)` (`consultation.ts:495-497`),
   stored on the record and re-checked by the invariant; it caps the eventual reply skill at the
   published accuracy, so a long brief cannot manufacture certainty.
5. **Settlement once.** `postLedgerEntry` is called once at booking (`:523-539`) and
   `finance.cashCents` is replaced from the posted ledger (`:540-547`); there is no second fee
   posting at Night. Cancellation before arrival refunds the same derived cost
   (`cancelConsultation`, `:1529+`); after the reply is due the fee is forfeited by design.
6. **Durability / year boundary.** Records carry `requestedYearIndex`; the shared 24-cap and the
   6-per-specialist cap are counted per year (`:451-462`), while retained records survive across
   years and are pruned only when over 24 (`:327-364`). `addInfoDays` wraps dates on the same
   365-day algebra used by all info artifacts.

## Not established

- Whether any fixed-seed run can book profitably through this rail; needs an authorised run.
- Dispatcher admission at runtime was not re-probed — classification rests on the static guard
  chain and closed schema, per the prompt's source-first rule.
