# Verification

Re-derived on 2026-12-30 against the current `src/` and `lat.md/` tree with a
`seed: '1'` dispatcher probe (`probes/probe-custom-hire-loop.seed1.ts`, output
`probes/probe-custom-hire-loop.seed1.out`).

## Prompt anchors resolved

| Anchor | File present | Symbol present | Exported | Live caller(s) in `src/` |
|---|---|---|---|---|
| `engine/ancillary-income.ts#customWorkMarginCents` | yes | yes | yes (barrels) | **none** (tests + `public/engine*.ts` only) — F57-02 |
| `engine/ancillary-income.ts#customWorkLateLiabilityCents` | yes | yes | yes | `tools/registry/finance.ts:3217`, `engine/custom-job-market.ts:711` |
| `engine/ancillary-income.ts#customWorkStandingHit` | yes | yes | yes | `tools/registry/finance.ts:3228`, `engine/custom-job-market.ts:719` |
| `engine/ancillary-income.ts#cappedAncillaryIncomeCents` | yes | yes | yes | `tools/registry/finance.ts:3189`, `engine/diversified-enterprises.ts:704` |
| `engine/ancillary-income.ts#ancillaryDominanceGuard` | yes | yes | yes | `tools/registry/finance.ts:3171`, `engine/diversified-enterprises.ts:705` |
| `tools/registry/finance.ts#record_ancillary_income` | yes | yes | tool | registered (order 59), dispatcher-probed |
| `engine/observe.ts#buildObservation` | yes | yes | yes (`observe.ts:5509`) | observation tool path; customHire slice at `observe-views.ts:2739` |
| `tools/input-schema-fallbacks.*` | yes | yes | — | fallback key lists exist for `record_ancillary_income`, `post_custom_offer`, `quote_custom_job`, `accept_custom_job` |

All three `lat.md` docs named by the prompt were read
(`marketing-channels.md`, `community-welfare.md`, `machinery-labor.md`) plus
`enterprise-economics.md` (which is where the custom-hire authority actually
lives — F57-03).

## Evidence classes used

- `source-verified` — symbol, export and live caller chain in `src/farmbench/**`.
- `runtime-probed` — dispatcher call on `seed: '1'`; raw output in
  `probes/probe-custom-hire-loop.seed1.out`. No model provider was invoked.

## Probe steps included

`get_observation` (before/after offer), `quote_custom_job`, `post_custom_offer`
(post, duplicate, same-id-different-terms, licence, year cap),
`record_ancillary_income` (no offer, no evidence, licence gate, fake price,
phase caps, same-day replay, next-day replay, late job, unknown neighbour, wage
path, season clamp), `accept_custom_job` (tillage accept, duplicate accept,
harvest maturity gate). The probe ran 3 simulated days; no 365-day tick loop
was executed (see Stage 8, coverage note).

## Verdict basis

- **Reachable & stateful:** yes — offer gate, settlement, caps, liability,
  standing and ledger all move real state (Stage 8 table).
- **Not fully ready:** F57-01 (same-day replay), F57-02 (dead margin helper,
  caller costs), F57-04 (observation gaps), plus the documentation routing gap
  (F57-03).
