# Stage 5 — Pricing, rate curves and reputation of the reply

**Verdict: partially functional.** The 15000¢ fee is fixed by `SPECIALISTS` and charged once; reliability is engine-controlled (`0.86`/`0.12`) and brief quality is bounded. But for the agronomist the reliability numbers never influence the emitted advice because the conflict branch dominates.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| Fee fixed at 15000¢ in `SPECIALISTS`, not caller-supplied | `src/farmbench/engine/consultation.ts:25-32` (`:27` costCents) | source-verified | Reachable | Pass |
| Reliability 0.86 / bias 0.12 engine-controlled | `consultation.ts:29-30`; used `:299-315` | source-verified | Effective | Fail-effect (AGRO-003) |
| `briefQuality = clamp(0.6 + len/200, 0.5, 1)` bounds improvement | `consultation.ts:232` (min 12 chars ⇒ effective `[0.66,1]`) | source-verified | Effective | Fail-effect (AGRO-003) |
| Skill = accuracy × briefQuality | `consultation.ts:307` | source-verified | Effective | Computed but inert |
| Confidence clamped `[0.3,1]`, 3-decimal rounding | `consultation.ts:308-315` | source-verified | Effective | Pass (bounded) |
| Conflict flag persisted from specialist, read from record | `consultation.ts:244` (write), `:299` (read), `tools/registry/consultation.ts:79` (status) | source-verified | Observable | Pass |
| No brief/argument mints cash or inflates accuracy | args only feed text; cost from `SPECIALISTS` (`consultation.ts:223,254,259`); confidence clamped (`:308-315`) | source-verified | Settled | Pass |
| Standing/reputation read or updated by consult | none: `reputation.ts:18-28` has no agronomist key; no import in `consultation.ts` | source-verified | Settled | Fail (AGRO-002) |

## Full trace

- **Public tool / action + exact schema.** `manage_consultation action:'request'` accepts no price/accuracy/bias argument; schema keys exclude them (`input-schema-fallbacks.json` `tools.manage_consultation`).
- **Registration / availability predicate.** Single `observe` entry, phase `M/A/E` (`tools/registry/consultation.ts:21-24`; `tools/registry.ts:498-517`).
- **Handler.** `tools/registry/consultation.ts:39-45` passes `state.clock` — the agent cannot supply a different clock/seed.
- **Engine mutation.** Charge from `SPECIALISTS[specialistId].costCents` (`consultation.ts:254,259`); `briefQuality` stored in the record (`:232,243`); reply `confidence`/`suggestion` derived at Night (`:299-323`).
- **Scheduler / Night caller.** `finance-system.ts:139`; `seed` comes from `systemSeed(context)` (`finance-system.ts:99`), not a caller.
- **Persisted state + invariants.** `costCents >= 0`, `confidence ∈ [0,1]` checked by `assertConsultationState` (`invariants-extra.ts:1026,1031-1032`), via `invariants.ts:133`.
- **Observation / alert.** `status` publishes `costCents`? No — it publishes specialist/arrival/confidence/suggestion/conflict but omits `costCents` and `briefQuality` (`tools/registry/consultation.ts:70-80`); AGRO-005.
- **Ledger / NAV settlement.** One `professional_fees` debit + `cash` credit of 15000¢ (`consultation.ts:246-262`); `cash` included in NAV (`scoring.ts:508`).
- **Exact source symbols / evidence class.** All `source-verified`; "fees, accuracy, bias published" is `committed-artifact` (`lat.md/information-programs.md:55`).
- **Named cross-checks.** `SPECIALISTS` `consultation.ts:16`, `briefQuality` `:232`, `confidence` `:308`, `COUNTERPARTY` `reputation.ts:18`.

## Gaps carried forward

- AGRO-003 (High): reliability model inert for agronomist.
- AGRO-002 (High): no standing read/update.
- AGRO-005 (Medium): `briefQuality`/`costCents` not surfaced in status/observation.
