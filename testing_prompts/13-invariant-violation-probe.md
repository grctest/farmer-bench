# Testing prompt: The invariant-violation probe

This is **not** a production strategy. It is a fail-fast test: deliberately push state toward invalid configurations and confirm that the single invariant gate attributes each failure to exactly one subsystem instead of allowing corrupt state to persist. Expected rejections are successful outcomes; silent acceptance is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/simulation.md` — Farm state and invariants; `lat.md/invariants.md` — hub and per-domain validators.
- `lat.md/state-seams.md` — per-domain state modules; `lat.md/state-model.md` — core/extended shape.
- `lat.md/finance.md` — balanced ledger; `lat.md/scheduler.md` — coverage invariants; `lat.md/machinery-labor.md` — org hierarchy.
- `lat.md/environmental-systems.md`, `lat.md/compliance-trade.md`, `lat.md/livestock-systems.md` — domain-specific validators.
- `lat.md/error-model.md` — boundaries and fallback warnings.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and which invariants are documented.

## 2. Test objective

Adopt the perspective of a tester attempting to create impossible states through legal-looking tool calls: over-span org charts, non-foreman supervisors and cycles, unknown work-order operations, unsorted/overlapping coverage runs, unbalanced ledger postings, over-capacity herds, invalid machinery factory options, coverage masks beyond run caps without fallback, inactive domains with active systems, and off-by-one money/units. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Hub gate** — `assertStateInvariants` runs on every tick and snapshot read; each failure names one subsystem.
2. **Foundation** — worker/org hierarchy checks reject cycles, unknown managers, non-foreman supervisors, over-span.
3. **Scheduler** — `assertCoverageInvariants` rejects unsorted/overlapping runs; RLE caps trigger the logged legacy fallback, not silent corruption.
4. **Ledger** — `assertLedgerBalanced` rejects every unbalanced posting; negative/overflow money handled.
5. **Livestock/environment** — herd housing caps, reserves, manure/storage, welfare and pathway invariants hold.
6. **Domains** — `assertDomainCapabilities` fails if a dependent system runs without its domain.
7. **Recovery** — after an intentional rejection the session remains usable; no half-applied mutation survives.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended. Specifically inspect:

- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `invariants-foundation.ts`, `invariants-livestock.ts`, `invariants-advanced-systems.ts`, `invariants-extra.ts`, `invariants-waste.ts`, `manure-invariants.ts`, `invariants-community.ts`, `invariants-sensing-marketing-water.ts`.
- `src/farmbench/engine/delegation.ts#assertOrgHierarchy`, `src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants`, `src/farmbench/engine/ledger.ts#assertLedgerBalanced`, `src/farmbench/engine/active-domains.ts#assertDomainCapabilities`.
- `src/farmbench/engine/facade.ts#endPhase`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/runner/dispatcher.ts` (transactional invoke/batch rollback), `src/farmbench/core/money.ts`, `src/farmbench/core/units.ts`.
- `src/farmbench/core/fallback-warnings.ts`, `src/farmbench/tools/tool-codes.ts`, `src/farmbench/engine/state/types.ts#FarmState`.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not remove or loosen invariants to make a call succeed; a correct rejection is a pass. Record any state that survives in an invalid form.

## 6. Deliverables

Create a new folder named `testing-readiness/invariant-violation-probe/` in the root of the project (separate from `agent-readiness/`). Within it create markdown documents per invariant family, citing the relevant `lat.md` docs and source files, recording which guard fired and what code was returned, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
