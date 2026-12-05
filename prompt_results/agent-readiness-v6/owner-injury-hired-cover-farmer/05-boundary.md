# 107 Stage 5 — Boundary (recovery / death)

**Stage verdict: PARTIAL.** Recovery is deterministic and complete. Death
freezes the tick at the facade and is reported by operations, but scoring
has no deceased outcome and the dispatcher does not gate on death
(F107-03, Medium).

## Evidence matrix

| Gate | Evidence | Exact symbol |
|---|---|---|
| Exposed | `get_owner_status` (condition/recovery/capacity), `rest_until_fit` (owner-only, dispatcher-owned multi-day rest), `settle_owner_lifecycle` (`retire`/`death`, requires `confirm` + named successor). | `tools/registry/labor.ts` (`rest_until_fit`); `tools/registry/operations.ts` (`settle_owner_lifecycle`) |
| Reachable | Recovery requires no tool (Night decrements); `rest_until_fit` available only while owner unavailable. Death only via explicit `recordOwnerDeath` through `settle_owner_lifecycle` — no random death roll (illness onset is cause-gated). | `labor-system.ts` recovery branch; `owner-lifecycle.ts#recordOwnerDeath` |
| Executed | Injury: immobile window then convalescent multiplier ramp to 1 at `recoveryDaysRemaining = 0` (`clearInjuryDetails`); capabilities unblock as seam clears. Illness: `advanceOwnerIllnessNight` decrements, returns to active/retired with `OWNER_ILLNESS_RECOVERED` notice; severe-injury escalation (2%) and late-career retirement rolls are seeded. | `labor-system.ts`; `owner-lifecycle.ts#advanceOwnerIllnessNight`, `#advanceOwnerIllnessDay` |
| Effective | Recovered owner regains W-owner booking (`operatorQualifiedForOperation`) and off-farm income (`ownerAvailableFromState`). Death: `ownerLaborFactor = 0`, `isOwnerAvailableForWork = false` forever. | `owner-health.ts#isOwnerAvailableForWork`; `scheduler/index.ts` |
| Observable | Recovery day published in status/guidance; `OWNER_DECEASED` notice + `runOver: true` in settle response. No death outcome in observation terminal fields. | `operations.ts` settle handler |
| Settled/durable | Facade tick: `if (isBankrupt \|\| isRunOverByOwnerDeath) return run` — clock frozen, no crash (source-verified). **Gap:** `FarmOutcome` has no deceased variant (`completed|bankrupt|agent_failure|provider_failure|interrupted`); `scoreFarmRun` resolves deceased-but-solvent runs as `completed`/holding. Dispatcher terminal gate checks `bankruptcyReason` only, not death — non-owner tools remain invocable post-death unless phase/availability says otherwise. | `facade.ts` tick gate; `scoring.ts#FarmOutcome`, `#scoreFarmRun`; `dispatcher.ts` terminalReason |
| Repeatable/economical | Guard paths fail safely: `recordOwnerDeath` rejects bad day/year, deceased cannot retire/fall ill (RangeErrors → `PRECONDITION_FAILED`). A second settle on a deceased owner re-records same status (idempotent-ish notice via unique id). | `owner-lifecycle.ts` guards |

## Trace

Night recovery decrement → seam clear → availability predicate flips →
scheduler/dispatcher unblock. Death: `settle_owner_lifecycle` →
`ownerLifecycle.status='deceased'` → facade freeze + operations
`runOver` — but scoring/dispatcher chains were never extended, hence
F107-03.
