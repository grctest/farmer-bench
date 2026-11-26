# Stage 1 — Identity, service ID and discovery

**Bottom line:** The accountant is a real, uniquely registered provider-visible specialist with the exact published constants, but the agent cannot discover the fee, reply lag, accuracy, bias or topic scope before committing. **Partially functional.**

## Full trace

| Trace element | Reality | Exact source symbols | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `manage_consultation` (actions `request`, `status`). Generated closed fallback schema admits `action`, `specialistId`, `specialist_id`, `topic`, `subject`, `brief`, `question`; no `required` alternatives | `src/farmbench/tools/registry/consultation.ts:17-89` (`consultationToolEntries`, `name` :21, `action`:23, `phase` :24); `src/farmbench/tools/input-schema-fallbacks.json` key `manage_consultation`; `src/farmbench/tools/registry.ts:243-256,392-402` | SV |
| Registration / availability predicate | One entry (order 92.6, domain `observe`, phase `M/A/E`), no `available`/`prerequisite`, not a placeholder. `providerVisibleTools` filters only `placeholder===true`; `TOOL_BY_NAME` throws on duplicates | `src/farmbench/tools/registry/consultation.ts:19-24`; `src/farmbench/tools/registry.ts:130,380-429,432-441,520-522` | SV |
| Handler | `request` reads `specialistId` via `stringArgAny('specialistId','specialist_id')`, `topic` via `('topic','subject')`, `brief` via `('brief','question')`, calls `requestConsultation(state, ..., state.clock)`. `status` returns `specialists: Object.keys(SPECIALISTS)` and request rows | `src/farmbench/tools/registry/consultation.ts:27-63,64-83` | SV |
| Engine mutation | `SPECIALISTS.accountant = {costCents:20_000, lagDays:5, accuracy:0.88, bias:0.02, conflict:false}`; `isSpecialistId`; `SPECIALIST_TOPICS.accountant=['finance']`. `requestConsultation` writes a `ConsultationRecord` with stable id `CONSULT-<year>-<day>-<index>` | `src/farmbench/engine/consultation.ts:16-65` (accountant :41-48), `:68-73`, `:99-108` (:105), `:182-275` (:234) | SV |
| Scheduler / Night caller | Identity is constant; no time-dependent mutation at registration. Specialist ID is stable across tick and year boundary because `SPECIALISTS`/`SpecialistId` are immutable module constants | `src/farmbench/engine/consultation.ts:16-68` | SV |
| Persisted state + invariants | `extendedSystems.consultations.requests` (optional, canonically omitted when unused). `assertConsultationState` checks specialist id, topic, brief, day range, cost, confidence/suggestion vocabulary and caps | `src/farmbench/engine/consultation.ts:138-148,164-180`; `src/farmbench/engine/state/invariants-extra.ts:~1010-1044`; `src/farmbench/engine/state/invariants.ts:42,133` | SV |
| Observation / alert | `consultationAlerts` emits pending/ready alerts; `CONSULT_REPLY_READY` notice on resolution. **No tool surfaces fee/lag/accuracy/bias/topics** — only `Object.keys(SPECIALISTS)` | `src/farmbench/engine/consultation.ts:333-343,348-369`; `src/farmbench/engine/observe-views.ts:2147`; `src/farmbench/tools/registry/consultation.ts:69` | SV |
| Ledger / NAV settlement | Not applicable to identity; fee settlement traced in stage 10 | `src/farmbench/engine/consultation.ts:246-274` | SV |
| Design intent | Docs state `SPECIALISTS` "publishes fees, lags, accuracy and bias" and the agent should "discover the fee, lag and topic before committing" | `lat.md/information-programs.md:51-55`; `plan-prompt/contractors-13-accountant.md:45` | CA |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Accountant constants are exactly 20,000¢ / 5 d / 0.88 / 0.02 / conflict=false and topic `finance` | SV | `consultation.ts:41-48,105` |
| `manage_consultation` is registered once, non-placeholder, provider-visible, phase M/A/E | SV | `registry/consultation.ts:17-24`, `registry.ts:130,520-522,432-441` |
| Exported schema admits both `specialistId` and `specialist_id`, `topic`/`subject`, `brief`/`question` | SV | `input-schema-fallbacks.json`, `registry.ts:243-256` |
| No alias collapses accountant into lawyer or union rep (`SPECIALIST_TOPICS` is disjoint; lawyer=`contract`, union_rep=`labour`) | SV | `consultation.ts:99-108` |
| Agent can discover fee/lag/accuracy/bias before booking | **Fails** — `status` returns names only; no other tool reads `SPECIALISTS` | SV | `registry/consultation.ts:69`; `grep SPECIALISTS` in `src/farmbench/tools` |
| Specialist ID stable across tick/year | SV | `consultation.ts:16-68` |

## 7 gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Partial | Exactly one provider-visible entry and correct schema, but discovery of price/lag/topic fails (F-02) |
| Reachable | Pass | No hidden state gate; available in M/A/E |
| Executed | Pass | Handler routes to `requestConsultation` |
| Effective | Pass for identity only | Identity constant is real; service outcome absent (stage 2) |
| Observable/recoverable | Partial | Status/alerts exist; pricing metadata absent (F-02) |
| Settled/durable | Pass | ID stable across boundaries |
| Repeatable/economical | Pass for identity | — |

Related findings: **F-02**, **F-08**.
