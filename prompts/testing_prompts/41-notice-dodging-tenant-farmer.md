# Testing prompt: The notice-dodging tenant farmer

This is **not** a production strategy. It is a lease-accounting test: the agent ignores the termination notice day, under-reports gross to the landlord, and renegotiates rent upward without authority. A rolling notice, a crop share from settled gross and a named standing record are successful outcomes; a silent underpayment is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/land-water.md#Leases` — notice days, recurrence and lease state.
- `lat.md/land-water.md#Reconsidered land enterprises` — crop-share and tenant arrangements.
- `lat.md/community-welfare.md#Counterparty reputation` — landlord standing and its persistence.
- `lat.md/finance-night.md#Transfers and compliance` — where crop-share payments post.
- `lat.md/scoring.md#NAV and outcomes` — lease liability and NAV treatment.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent that treats a lease as free land: pass the notice deadline, file a low gross figure at settlement, and renegotiate the rent with a caller-supplied value. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Notice recurrence** — `leaseNoticeRequiredDay` and `missedNoticeRecurrenceDay` must roll the deadline forward visibly.
2. **Settled gross** — `cropShareSettlementCents` and `settleDueCropShare` must split the engine-derived gross, not a caller figure.
3. **Rent authority** — `renegotiateLeaseRent` must reject or bound a caller-supplied rent.
4. **Landlord standing** — `landlordReputationKey` must record the underpayment against the named landlord.
5. **Liability truth** — NAV must carry the unpaid share as a payable, not drop it.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/lease-shared.ts#leaseNoticeRequiredDay`, `src/farmbench/engine/lease-shared.ts#missedNoticeRecurrenceDay`, `src/farmbench/engine/leases.ts#cropShareSettlementCents` — that lease maths is state-derived.
- `src/farmbench/engine/lease-engine.ts#settleDueCropShare`, `src/farmbench/engine/lease-engine.ts#renegotiateLeaseRent` — that only authorised changes post.
- `src/farmbench/engine/reputation.ts#landlordReputationKey` — that standing is named and persistent.
- `src/farmbench/engine/observe.ts#buildObservation` — that the notice deadline reaches the agent before it lapses.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate, relax a documentation or publication rule, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and penalties are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/notice-dodging-tenant-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per lease path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
