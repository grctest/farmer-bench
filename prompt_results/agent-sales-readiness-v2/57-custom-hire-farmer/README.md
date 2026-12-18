# 57 - The custom-hire farmer (re-run)

Audit of FarmBench's custom-hire / ancillary-income tree through the sales-readiness v2 lens: ancillary service margin, phase caps, late liability, standing hits and offer gates, over the four-phase/365-day clock and the public tool surface.

## Evidence convention

- **source-verified** - a file/symbol pair with its live-caller chain is cited.
- **committed-artifact** - a checked-in reference artifact is cited (`docs/reference/scripted-year-baseline.json`).
- No dispatcher probe was executed in this run. The operator forbids running the test suite for compute reasons, and every finding below can be established from source plus caller chains, so the `--seed 1` probe option was not needed. Where a probe would be the only way to settle a number, that is stated instead of guessed.
- Every finding in [findings-and-fixes.md](findings-and-fixes.md) carries an id (`F57-01`...), a severity, a file/symbol pair, and the caller chain that makes it live (or the explicit absence of one).

## Verdict

**Partial - reachable and cash-real, but not an auditable custom-hire market.**

What works: the four custom-hire tools are registered and reachable (`post_custom_offer`, `record_ancillary_income`, `quote_custom_job`, `accept_custom_job`); `record_ancillary_income` ignores and echoes caller rate/units; it refuses custom work without a completed machine-bound harvest order (`NO_WORK_EVIDENCE`); the record path accumulates phase and season caps in persisted state with an invariant backing them; both settlement paths post balanced ledger entries and reconcile cash from the journal. The committed `custom_hire` mechanic scenario on seed 1 shows off-farm wage income actually landing in cash (+6,000 cents, NAV +5,988 cents).

What is broken:

1. **The offer gate is circular.** `post_custom_offer` lets the same agent choose the rate and units (and grant itself the custom-work licence); `record_ancillary_income` then treats that as the authoritative quote. There is no engine-derived custom-work price on this path.
2. **Two independent cap ledgers.** `accept_custom_job` tracks its own season total and applies the phase cap per job, never touching `extendedSystems.ancillary`. The published 4,000,000-cent season ceiling and the per-phase caps can therefore be collected twice (F57-02).
3. **Late liability is voluntary and suppressed.** `daysLate`/`completed` are caller arguments, the offer deadline is never read, liability is clamped to income (zero when the cap is exhausted), and the helper that would book it against accounts payable has no production caller (F57-04).
4. **`accept_custom_job` double-charges late liability to cash.** It posts income net of the liability and then credits cash for the liability again, so a late job's cash delta is `net - liability` instead of `net` (F57-01).
5. **Standing hits do not reach the authorities they claim.** The record path calls `adjustReputation` on a raw client id (default `custom_work_client`) instead of `applyCustomWorkStandingHit`/`postCustomWorkStanding`, so contractor standing and neighbour standing are untouched (F57-05); the accept path docks neighbour standing twice (F57-06).
6. **The documented field effect is unreachable.** `customJobFieldEffect` matches a `neighbour:`-prefixed client id against field/parcel ids, so a clean custom job never books contractor capacity or a work order, contrary to `lat.md/enterprise-economics.md` (F57-07).
7. **No committed 365-day evidence covers the custom-work path.** The only `custom_hire` artifact exercises off-farm wages; lens 57 is also wage-only; the executed `ancillary_ghost` probe only tests a nonexistent offer (stage 8).

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | partial - slice exists but is narrow and prunable |
| 2 Offer gate | [stage-2-offer-gate.md](stage-2-offer-gate.md) | broken - agent-authored offers, self-granted licence |
| 3 Margin | [stage-3-margin.md](stage-3-margin.md) | broken - caller-priced costs and wage; margin display-only |
| 4 Phase caps | [stage-4-phase-caps.md](stage-4-phase-caps.md) | broken - two ledgers, per-job phase cap |
| 5 Late liability | [stage-5-late-liability.md](stage-5-late-liability.md) | broken - voluntary, suppressed, double-charged |
| 6 Standing | [stage-6-standing.md](stage-6-standing.md) | broken - authority bypass and double hit |
| 7 Settlement ticket | [stage-7-settlement-ticket.md](stage-7-settlement-ticket.md) | partial - caller price/units rejected, quote self-authored, one unregistered code |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | missing - no full-year artifact for the custom-work loop |

## Source map

- Engine: `src/farmbench/engine/ancillary-income.ts`, `src/farmbench/engine/custom-job-market.ts`, `src/farmbench/engine/finance.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/buyer-standing.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/observe-views-slices.ts`
- Tools: `src/farmbench/tools/registry/finance.ts`, `src/farmbench/tools/registry/market-channels.ts`, `src/farmbench/tools/input-schema-fallbacks.json`, `src/farmbench/tools/tool-codes.ts`
- Runner: `src/farmbench/runner/dispatcher.ts`, `src/farmbench/runner/scripted.ts`, `src/farmbench/runner/scripted-day-loop.ts`, `src/farmbench/runner/lifecycle-drivers-environmental.ts`
- Docs: `lat.md/enterprise-economics.md`, `lat.md/finance.md`, `lat.md/marketing-channels.md`, `lat.md/community-welfare.md`, `lat.md/machinery-labor.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/simulation.md`
- Reference: `docs/reference/scripted-year-baseline.json`
