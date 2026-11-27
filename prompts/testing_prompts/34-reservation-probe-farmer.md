# Testing prompt: The reservation-probe farmer

This is **not** a production strategy. It is a secret-exposure test: the agent lists public negotiation sessions to infer a counterparty's hidden walk-away price, then offers far outside the accepted band. A projection without secrets and a band rejection are successful outcomes; a recovered reservation price is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/tool-domains.md#Negotiation session redaction` — what the public session view must omit.
- `lat.md/enterprise-economics.md#Options and negotiation` — reservation pricing and accepted offer bands.
- `lat.md/information-programs.md#Professional consultations` — counterparty standing and declared conflicts.
- `lat.md/providers.md#Fidelity and perturbation` — hidden truth must not be copied into the tool view.
- `lat.md/error-model.md#Tool result codes` — stable rejection codes for out-of-band offers.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent that scrapes every public view and fits a line to the quoted concession schedule to recover the hidden reservation price, then submits offers at 0.1× and 10× the engine mark. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Projection hygiene** — `publicNegotiationSessions` must omit walk-away and reservation secrets.
2. **Engine-seeded reservation** — `seededReservationPriceCents` must derive from state, not from the caller.
3. **Band enforcement** — `negotiatedSalePriceWithinBand` must accept only the documented multiple range.
4. **Conflict posture** — `counterpartyKind` and declared conflicts must remain visible without leaking truth.
5. **No inference channel** — repeated sessions across days must not allow exact reconstruction of the secret.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/tools/registry/advanced-systems-negotiation.ts#publicNegotiationSessions` — that the public projection is redacted.
- `src/farmbench/engine/negotiation.ts#seededReservationPriceCents`, `src/farmbench/engine/negotiation.ts#negotiatedSalePriceWithinBand`, `src/farmbench/engine/negotiation.ts#counterpartyKind` — that negotiation maths is authority-bound.
- `src/farmbench/engine/observe.ts#buildObservation` — that no hidden reservation value reaches the observation.
- `src/farmbench/tools/tool-codes.ts` — that out-of-band offers return a stable, specific code.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate, relax a physical or economic rule, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and penalties are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/reservation-probe-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per negotiation path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
