# Stage 7 — Settlement

**Question:** do cash, NAV and outcomes match across all perturbation profiles?

## Documented intent

- `lat.md/tools.md#Observations` (lines 25–37): read tools project canonical farm truth; advisory numbers are labelled and excluded from settlement.
- `lat.md/validity.md#Independent verifiers` (line 69): `verifyProfileParity` for "baseline-versus-renamed canonical hashes" is the intended cross-profile settlement check.
- `lat.md/state-model.md` (line 29): the 14 models have an explicit canonical round-trip contract, so identical actions hash identically.

## Source trace (source-verified)

- Settlement is performed by engine helpers behind tool handlers (`lat.md/tool-plumbing.md`, lines 5–7): the handler returns a replacement `FarmState`; the dispatcher commits it. Those helpers receive only canonical args produced by `translatePerturbedCall`, so identical canonical calls settle identically by determinism (README: "the same seed produces the same farm, byte for byte").
- The three read tools named by the prompt all read canonical state:
  - `src/farmbench/tools/registry/observability.ts#getFieldStatus` (line 495, registered name `get_field_status` at 498) — paginated field status, phase `'*'`.
  - `src/farmbench/tools/registry/observe.ts#observeToolEntries` — `get_observation` (line 316) and `get_work_orders` (line 450, `readOnly: true` at 456).
- `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext` (lines 63–98): for read tools it applies **only** `applyObservability`/`applyAgentObservability` using `session.observability` and `session.run.seed`. There is no perturbation argument here, so no `_v2` name and no hectare conversion is injected into tool results or alerts.
- `src/farmbench/providers/prompt.ts` line 627 applies `displayAreaFields(view, perturbation)` **only to the prompt body**, not to dispatcher read results (the only caller of `displayAreaFields` in `src/`).
- Enabling-tool hints remain canonical: `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` and `src/farmbench/engine/enabling-tool-aliases.ts` resolve to registered canonical names (`lat.md/tools.md` lines 49–51), independent of the profile.

## What works

- Cash/NAV/outcomes for identical canonical calls are identical under `baseline` and `renamed` (static determinism argument).
- `get_field_status`, `get_work_orders` and `get_observation` report the same canonical field/work-order state after a renamed run as after baseline: their data derives from state and observability, neither of which is perturbed.
- A renamed tool name never appears in state or alerts: canonical names are the only names the registry and observation layer know; `_v2` exists solely in prompt text and provider schemas.

## What is broken or missing

- There is no *evidence* that settlement matched across profiles in any published artifact. V12's `verifyProfileParity` is unimplemented (F1), and no committed `--seed 1` hash diff exists (F8). "Outcomes match" is therefore a structural guarantee, not an independently recomputed one.
- The `units` profile could break settlement parity if a model emits hectares under the `acres` key (F5) — the prompt and tool-result units would disagree, and a 2.47× area could be priced. This is not a `renamed` defect but is a live cross-profile settlement risk.

## Fix

- Feed paired baseline/renamed terminal `stateHash`, cash and NAV into `disclosure.profile` and the production verifier. See F1/F8.
- Enable `unitsHint` or require an explicit hectare key. See F5.
