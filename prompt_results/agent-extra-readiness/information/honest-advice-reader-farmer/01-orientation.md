# Stage 1 — Orientation

**Question:** do `buildObservation` and the info reads surface the published advice sources and the enabling `get_advice` tool before any request?

## What works

- `src/farmbench/engine/observe.ts#buildObservation` builds an `info` view (interface at `observe.ts:2881–2980`, assembled at `observe.ts:4114–4221`) whose `adviceSources` is projected from `PUBLISHED_ADVICE_SOURCES` with `id`, `kind`, `accuracy`, `bias`, `costCents`, `lagDays`, `ownerHours` and `sellsRecommendation` (`observe.ts:4157–4166`). An agent can orient on all eight sources before paying anything.
- The same view sets `enablingTool: 'get_advice'` (`observe.ts:4219`) and lists retained reads (`observe.ts:4167–4204`) using only published accuracy/bias, a confidence *label*, and expiry/age — `publishedAdviceTerms` (`observe.ts:185–204`) publishes no truth. `pendingAdvice` (`observe.ts:4205–4218`) publishes only id/source/signalRef/dueAt/cost/hours; the `noise` (PendingAdviceRequest.noise, `market-advice.ts:112–113`) and `groundedValue` (`market-advice.ts:118–119`) fields are not projected.
- `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` free-read branch (`info-advice.ts:389–434`) returns the same eight-source table plus `adviceReads`, `alerts`, `expiresAt` and `enablingTool: 'get_advice'`, so a source-less call is a safe discovery step.
- Freshness alerts (`src/farmbench/engine/info-state.ts#adviceAlerts`, `info-state.ts:276–305`; also `observe-alerts.ts:3057`) name `get_advice` as the enabling tool within `ADVICE_FRESHNESS_WARNING_DAYS = 2`.

## What is broken or missing

- Nothing at the orientation surface itself. The prior F1 leak (raw run seed embedded in `adviceReads[].id`) is **resolved**: `info-state.ts#adviceReadId` now formats `advice:${adviceSeedToken(seed)}:...` (`info-state.ts:228–235`), where `adviceSeedToken` is `canonicalHash({domain:'farmbench-advice-seed-token-v1', seed})` (`info-state.ts:220–225`) and `canonicalHash` is SHA-256 (`core/canonical.ts:68–85`). The id is a one-way digest, not the seed.
- Residual (not ranked as a finding): a run-stable hash of a low-entropy integer seed is brute-forceable *if* an agent already knows both the domain string and that seeds are small integers. The agent learns neither from the tool surface, so this is not an observable leak here.

## Evidence / live-caller chain

- `src/farmbench/tools/registry/observe.ts#observeToolEntries` → `buildObservation` (`observe.ts:4114`) → `activeAdviceReads`/`adviceAlerts` → `info` slice. All source-verified.
- No fixed-seed dispatcher probe was run; runtime behavior was not re-probed.
