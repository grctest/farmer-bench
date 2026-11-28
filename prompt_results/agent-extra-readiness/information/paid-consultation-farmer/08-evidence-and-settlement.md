# Stage 8 — Evidence (fixed seed)

Probes confirm constants/vocabulary/scope; the cap and horizon findings are static-control-flow verified. [runtime-probed]

- Probe (`node --experimental-strip-types`, seed `'1'`): `MAX_CONSULTS_PER_SPECIALIST = 6`; `CONSULT_SUGGESTIONS = investigate,treat,change_plan,seek_second_opinion,no_action`; `SPECIALIST_TOPICS.vet = health`; `SPECIALISTS.accountant.lagDays = 5`. [runtime-probed]
- Live-caller chains: fee/latency/scope at `consultation.ts:295-458`; reply gate at `:516-601` called from `finance-system.ts:145`; alerts at `observe-views.ts:2937-2938`; tools at `registry.ts:141`. [source-verified]
- Cap-exhaustion and horizon-rejection findings are deterministic branches (`consultation.ts:377-388,408-419`) — full dispatcher run not needed; Bun absent and no live provider authorized. [source-verified]

Verdict: all four guarantees (fee, latency, scope, cap) are enforceable; two edge seams remain.
