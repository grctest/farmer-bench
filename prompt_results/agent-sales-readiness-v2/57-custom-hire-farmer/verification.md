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

## Post-implementation verification (2026-12-31)

Re-derived against the current tree after implementing every finding. All
commands were scoped to the touched files only.

| Command | Result | Notes |
|---|---|---|
| `bun test tests/unit/engine/custom-hire-sales-readiness.test.ts` | 6 pass / 0 fail | New regressions: cost refusal + margin, positive standing, persisted deadline + derived lateness, quote preflight, un-clipped accept liability, night cap retired |
| `bun test tests/unit/engine/ancillary-dominance-guard.test.ts` | 12 pass / 0 fail | Same-day replay now `ALREADY_SETTLED`; clean custom job on exhausted cap returns `ANCILLARY_DOMINANCE`; observation slice assertions |
| `bun test tests/unit/engine/custom-job-market-delivery.test.ts` | 14 pass / 0 fail | Accept-path dominance, un-clipped liability, invariant-valid fixtures |
| `bun test tests/unit/engine/custom-hire-operator-tools.test.ts` | 7 pass / 0 fail | Engine-authority posted terms, duplicate id rejection, observation offers, 365-day driver |
| `bun test tests/unit/engine/p1-ancillary-income.test.ts tests/unit/engine/waste-ancillary-income.test.ts` | 11 pass / 0 fail | Wage caps and ancillary wiring unaffected |
| `bun test tests/unit/engine/extended-systems-acceptance.test.ts -t "ancillary income is capped"` | 1 pass / 0 fail | Caller costs refused; engine-authority terms; capped second job |
| `bun test tests/unit/engine/waste-rumour-ancillary.test.ts` | 11 pass / 0 fail | Late standing hit and licence gate unchanged |
| `bunx tsc --noEmit -p tsconfig.sales57-check.json` | clean | Scoped type check over the touched engine, registry and test files |
| `bunx biome check <touched files>` | 0 errors (5 pre-existing warnings) | Formatting applied with `--write` |
| `lat check` | 283 pre-existing repo errors, none in `marketing-channels.md#Custom hire` or `community-welfare.md#Custom-work standing` | New sections validated |
| `bun prompt_results/.../probes/probe-custom-hire-loop.seed1.v2.ts` | exit 0 | Output saved to `probes/probe-custom-hire-loop.seed1.v2.out` |

### Probe v2 observations

- `ORIENTATION_CUSTOM_HIRE`: `customHire` present before any offer, neighbour
  offers with `fieldId`/`siteStandStage`/deadline, `phaseCapCents: 6000`,
  `remainingPhaseCapCents: 6000`, `licenceHeld: false`.
- `QUOTE_PREFLIGHT_LIST` / `QUOTE_PREFLIGHT_ONE`: `remainingPhaseCapCents`,
  `remainingSeasonCapCents`, `daysLate`, `lateLiabilityCents` all published.
- `POST_OFFER_ENGINE_TERMS`: engine terms `3375 x 1`, deadline key persisted;
  `POST_OFFER_DUPLICATE_ID` → `ALREADY_SETTLED`.
- `RECORD_CALLER_COSTS_REJECTED`: `VALIDATION_ERROR` /
  `CALLER_COSTS_NOT_ALLOWED`, cash unchanged.
- `RECORD_ENGINE_COSTED_MARGIN`: `costCents: 900`, `marginCents: 2475`,
  `uncappedMarginCents: 2475`; contractor 50→51 and neighbour-hansen 50→51.
- `REPLAY_SAME_DAY_EVENING` and `REPLAY_NEXT_DAY`: `ALREADY_SETTLED`, cash
  unchanged.
- `DOMINANCE_BLOCKS_CUSTOM`: `ANCILLARY_DOMINANCE`, `dominanceReason: "phase"`,
  zero posting.
- `LATE_LIABILITY_FULL_CLAIM`: `liabilityCents: 2531`, `losses` 2531.
- `ACCEPT_LATE_JOB_UNCLIPPED`: `liabilityCents: 3342` posted (claim not clipped
  to capped revenue).

### Environment limits

- `lat check` exits non-zero because other in-flight agent edits leave 283
  pre-existing errors; none reference this report's new sections or touched
  files.
- No 365-day tick loop was run (same coverage note as the original audit); the
  full-year driver test in `custom-hire-operator-tools.test.ts` still completes.
