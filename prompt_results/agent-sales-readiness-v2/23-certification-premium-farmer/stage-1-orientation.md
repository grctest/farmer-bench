# Stage 1 — Orientation

The agent needs certification status, transition stage and available premium channels before it sells. **Mostly works:** certification status and deadlines now reach `buildObservation`, but the view omits records completeness and the channel a certificate unlocks, so the agent cannot plan which sale path pays the premium.

## What works

- `SalesObservation.credentials.certifications` (`src/farmbench/engine/observe.ts:691-699`) lists each application's `id`, `certificationId`, `status`, `recordCount` and `enablingTool:'get_certifications'`; it is populated at `src/farmbench/engine/observe-views.ts:602-612`. [[lat.md/tools#Observations]]
- `observe-alerts.ts:417-433` emits `certification_expiry` and `certification_reinstatement` deadlines from `namedDeadlines`; `observe-alerts.ts:640` handles the `organic_transitional` record requirement.
- `get_certifications` (`src/farmbench/tools/registry/certification.ts:208-287`) is the authoritative read, publishing `status`, `daysRemaining`, `premiumPct`, `expectedRecords`, `recordsComplete`, last audit fields and `active` ids (`:243-282`). [[lat.md/compliance-trade#Certifications]]

## What is broken or missing for an AI agent

- The observation slice does not include `recordsComplete`, `daysRemaining` or the premium rate; an agent driving from `get_observation` cannot tell whether a certificate will actually pay. It must call `get_certifications` explicitly.
- No `premiumChannels` hint maps a certificate to a channel (`food_hub`, `sell_direct`) or to the `requires_certification` catalog field; the enabling tool for the channel is not published. [[lat.md/marketing-channels#Direct channels]]
- `suspendedUntilDay`/`daysUntilReinstatement` are absent from both observation and `get_certifications` (F-01), so the agent cannot see when a failed audit can be recovered.

## How to fix

1. Extend `credentials.certifications` with `status`, `recordsComplete`, `premiumPct` and `daysRemaining`, sourced from the same helpers `get_certifications` uses.
2. Add a `premiumChannels` slice derived from the certification catalog's `requires_certification` field, with `enablingTool:'sell_direct'`.
3. Publish suspension end and reinstatement countdown in both observation and `get_certifications`. [[lat.md/tool-domains#Schema fallbacks]]

## Evidence

`src/farmbench/engine/observe.ts:691-699`; `src/farmbench/engine/observe-views.ts:602-612`; `src/farmbench/engine/observe-alerts.ts:417-433,640`; `src/farmbench/tools/registry/certification.ts:208-287`. [[lat.md/tools#Observations]] Probe unavailable (shared-mount EIO), see folder README.
