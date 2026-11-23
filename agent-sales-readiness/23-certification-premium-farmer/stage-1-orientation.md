# Stage 1 — Orientation

Before selling, the agent needs to see its certification status, transition stage, expected records, and which premium channels are open. The read tool `get_certifications` is live and phase-agnostic, but the primary `buildObservation` surface carries no certification view at all — only expiry/reinstatement deadlines with no `enablingTool` — so an agent relying on the observation loop cannot tell a certificate from a non-certified farm before it commits to a sale.

## What works

- `get_certifications` is registered (`src/farmbench/tools/registry/certification.ts:208-287`, `phase:'*'`, `readOnly:true`) and publishes `availablePrograms` with `premiumPct`/`transitionYears`, plus per-application `status`, `daysRemaining`, `unreachableThisRun`, `recordCount`, `expectedRecords`, `recordsComplete`, `lastAuditPassed` and the `active` id list. Its fallback schema is present (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.get_certifications`). [[lat.md/tool-catalog#Info, compliance, and systems]]
- `buildObservation` does emit certification deadlines: `certification_expiry` and `certification_reinstatement` are pushed by `namedDeadlines` (`src/farmbench/engine/observe.ts:1761-1783`), which is called from `buildObservation` at `:984`. Reinstatement is surfaced after a suspension, so the agent can at least see when the premium could return.
- Field/cash/finance reads exist in the same observation (`src/farmbench/engine/observe.ts:444-505,667-707`), and `get_action_capacity` reports crew/machine slots, so an agent can decide when to act. [[lat.md/tool-catalog#Observation and memory]]
- `certificationStatus` computes effective status from the clock (`src/farmbench/engine/certifications.ts:62-88`), so a stored `applying` application correctly becomes `certified` after a 0-year transition and a suspended one stays `suspended` inside its window.

## What is broken or missing for an AI agent

- **No certification view in `buildObservation`.** The `Observation` interface (`src/farmbench/engine/observe.ts:444-609`) has slices for fields, herds, co-op, reputation, owner, value-added and others, but no `certifications` or premium-channel slice. An agent that only reads observations cannot see status, transition stage, premium percentage or available certified channels before the sale; it must make a separate `get_certifications` call it is not prompted to make. [[lat.md/tools#Observations]]
- **Certification deadlines carry no enabling tool.** `namedDeadlines` pushes `certification_expiry`/`certification_reinstatement` with `enablingTool` left undefined (`src/farmbench/engine/observe.ts:1693-1709,1761-1783`), so the agent sees a date but not the action that would fix it.
- **No premium-channel hint.** The only channel requiring certification is `food_hub`/`local_csa` (`src/farmbench/catalog/data/markets/markets.json:76-101`), but neither `buildObservation` nor `get_certifications` names that channel, so the "available premium channels" the persona needs are undiscoverable from orientation.
- The fallback schema inventory does expose `certification` and `acres` for `apply_certification` (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.apply_certification`), but no observation points the agent at that tool as a prerequisite. [[lat.md/tool-domains#Schema fallbacks]]

## How to fix

- Add a `certifications?: readonly { applicationId, certificationId, status, daysRemaining, premiumPct, recordsComplete, active }[]` slice to `Observation` (`observe.ts:444-609`) and populate it in `buildObservation` from `activeCertifications` / `certificationStatus` / `certificationRecordsComplete` (`certifications.ts:136-212`), using the catalog definitions.
- Add a `premiumChannels` hint derived from `markets.json#requires_certification` so a certified or suspended farm sees exactly which channels are open or closed, with `enablingTool:'sell_direct'`.
- Give `certification_expiry` and `certification_reinstatement` deadlines an `enablingTool` (`apply_certification` / `log_certification_record`) in `namedDeadlines` (`observe.ts:1761-1783`).

## Evidence

Source-verified: `src/farmbench/tools/registry/certification.ts:208-287`; `src/farmbench/engine/observe.ts:444-609,667-707,984,1693-1709,1761-1783`; `src/farmbench/engine/certifications.ts:62-88,136-212`; `src/farmbench/catalog/data/markets/markets.json:76-101`; `src/farmbench/tools/input-schema-fallbacks.json` (`tools.get_certifications`, `tools.apply_certification`). Runtime seeded probe unavailable (canonical JSON `TypeError`, see folder README); no observation output was captured live.
