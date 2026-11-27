# Stage 13 — Profit, invariants and repeatability

**Stage verdict: Partially functional** — invariants and tick/year durability are source-verified and guard paths fail safely, but economic viability is **not verifiable** without a runtime probe, and two standing/observability gaps remain from earlier stages.

## Public tool / action and exact schema

Full vet surface (stages 1–12) exercised across a fixed-seed 365-day persona frame: seed 3, `standard` ruleset, declining-herd opening scenario, four-phase days / 1,460 ticks. **Runtime was not re-probed**, so no success is claimed for this frame.

## Registration / availability predicate

Covered in stages 1–12. All vet tools are phase-gated M/A/E (Night only resolves replies/AI through the Night composer), livestock procedures require the `livestock` domain, and no tool accepts caller-controlled price/confidence/reputation.

## Handler / engine mutation

- Consult + reply + procedure handlers are deterministic and single-writer: only `advanceConsultationNight` writes `suggestion`; only the respective handlers mutate herd state and post fees.
- Guard paths verified safe by source: healthy-herd refusal (`registry-livestock-husbandry.ts:845-851`), out-of-scope/short-brief/budget/cash rejections (`consultation.ts:190-226`), restricted-product script gate (`livestock-husbandry.ts:908-919`), integer/positive head checks (`animal-care.ts:967-989`), 0% cash `INSUFFICIENT_FUNDS` on every fee path.
- Repeatability structure: consult records are never pruned, caps are per-run (24/6) and enforced again by `assertConsultationState` (`invariants-extra.ts:1006-1044`); standing persists in canonical state.

## Scheduler / Night caller

`runTick` (`engine/tick.ts:80`) runs the canonical system order and then `assertStateInvariants`; the finance Night composer (`finance-system.ts:86-145`) invokes `advanceConsultationNight` at line 139. Consultation state, herd state, ledger and reputation are all in canonical `FarmState`, so they survive the next tick and the year boundary (year rollover uses absolute-day coordinates in `consultation.ts:289,294` and `info-state.ts:200-204`).

## Persisted state and invariants

- `assertStateInvariants` (`engine/state/invariants.ts:89`) is the single fail-fast gate at every tick and snapshot read (`lat.md/simulation.md:29`).
- `assertConsultationState` enforces caps, unique IDs, valid topic/suggestion, 1..365 arrival, ≤6 per specialist, confidence 0..1.
- `assertLedgerBalanced` (`ledger.ts:214`) guards every posting; cash invariant holds because each handler derives `cashCents` from the posted ledger.
- Score: `scoreFarmRun` (`engine/scoring.ts:813`) and `bankruptcyReason` (`:1240`) are the shared terminal checks. NAV absorbs vet fees through reduced cash.

## Observation / alert

Pending consult, reply notice and resolved suggestion are published (stage 11); herd health/quarantine via `get_herd_status`; vet standing via `get_reputation`. Gaps `VET-01`/`VET-02` remain.

## Ledger / NAV settlement (reconciliation, source arithmetic only)

One cycle: −25,000¢ consult (`professional_fees`) at booking; at reply no charge; optional −8,000¢ `call_vet`, −1,500¢ pregnancy check, −12,000¢ assisted birth, −16,000¢+ euthanasia (1 head), or preventive/reproductive fees (stage 12). Each lowers `finance.cashCents` once and therefore terminal NAV. This arithmetic establishes the cost structure, **not** profit.

## Economic result

**Not verifiable.** No dispatcher probe was run (not authorized), and the scripted reference driver never calls `manage_consultation`, `call_vet`, `pregnancy_check`, `assist_birth` or `euthanize_livestock` (direct search of `runner/*.ts` returned no matches). The published reference (`README.md`, `docs/reference/scripted-year-baseline.json` — **committed-artifact**) measures crop/layer loops, not the vet. Neither seed 3 nor generic reference profitability establishes this specialist's profitability. Advice is an advisory-only product with no production effect, so its 25,000¢ cost must be justified by avoided loss from a subsequent procedure — a value that cannot be measured from source alone.

## Exact source symbols

| Symbol | File:line |
|---|---|
| `runTick` / canonical order | `src/farmbench/engine/tick.ts:80` |
| `assertStateInvariants` | `src/farmbench/engine/state/invariants.ts:89` |
| `assertConsultationState` | `src/farmbench/engine/state/invariants-extra.ts:1006-1044` |
| Night consultation pass | `src/farmbench/engine/finance-system.ts:139` |
| `scoreFarmRun` / `bankruptcyReason` | `src/farmbench/engine/scoring.ts:813`, `1240` |
| Scripted driver (no vet calls) | `src/farmbench/runner/scripted.ts:206` |

## Evidence matrix

| Gate | Check | Result | Evidence class |
|---|---|---|---|
| Durable | Consult/herd/ledger/reputation survive tick & year | Pass | source-verified |
| Repeatable | Caps/IDs revalidated across cycles | Pass | source-verified |
| Recoverable | Guard paths fail closed | Pass | source-verified |
| Effective | Standing read/update across cycles | Fail (`VET-01`) | source-verified |
| Observable | Budget/brief quality/next tool | Fail (`VET-02`) | source-verified |
| Economic | Fixed-seed 365-day profitability | Not verifiable | not re-probed |

## Regression scenarios

- **Positive:** A two-cycle source-level reconciliation (book → reply → `call_vet`, then repeat) produces two 25,000¢ and two 8,000¢ postings, balanced ledger, within 6/24 caps, with standing updated after `VET-01`.
- **Negative:** Exhausting the vet cap, requesting a 0% cash consult, or euthanizing more head than owned each returns a specific rejection with unchanged cash/ledger; no harness fault.

Runtime: **not re-probed**. See `VET-01`, `VET-02`, `VET-06`, `VET-08` in `findings-and-fixes.md`.
