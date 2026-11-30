# Species-chore steward farmer — agent-readiness v6 (current-source re-audit)

## Overall verdict: Partially functional

Species registration and all six chores execute through public tools with real state effects, a live Night caller, and care-ledger stamps. However, several seams are advertised but not consumed: the guardian-dog walk's own-herd control refresh has no risk consumer (F1, High), `get_species_status` truncates due work to a count (F2, Medium), and `collect_eggs` books already-accrued units rather than minting saleable inventory (F3, Medium). Three Low discovery/advisory gaps remain (F4, F5, F6). **Source-only** audit; no runtime success claimed.

- **Technical support:** Partially functional — chore execution/Night/care stamps execute; risk consumption, status detail and egg saleability are incomplete.
- **Economic viability:** Not verifiable — no persona counterfactual was run.

## Scope and run parameters

Persona: chore steward registering poultry/small-ruminant/guardian-dog detail and performing brooder, litter, egg, hoof, parasite and walk chores on schedule. Out of scope: disease diagnostics, ration formulation, breeding, marketing. Seed would be `--seed 1`; ruleset `standard`; opening: default livestock opening (guardian-dog herds reachable via `buy_livestock` + `assign_guardian`); horizon 365 days. **No probe run — runtime not re-probed.**

## Method and evidence labels

**source-verified** — traced directly in current `src/` (HEAD `b170effb`) on 2026-11-29; basis of every finding. **committed-artifact** — prior dated reports, leads only. **runtime-probed** — none authorized or run, so runtime is not re-probed. **historical** — prior claims not re-established. No `bun test`, full check chain, or live provider. A source-only audit can establish a defect, not dispatcher success or one-seed profitability.

Ranking: **Critical** (core-loop blocker/state corruption/harness crash/money mint), **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized schema/document/helper drift).

## Severity counts (current open)

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 1 | 2 | 3 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Registration | Fully functional | [stage-2-registration.md](stage-2-registration.md) |
| 3 | Chore execution | Partially functional | [stage-3-chore-execution.md](stage-3-chore-execution.md) |
| 4 | State effects | Partially functional | [stage-4-state-effects.md](stage-4-state-effects.md) |
| 5 | Alerts and Night effects | Partially functional | [stage-5-alerts-and-night-effects.md](stage-5-alerts-and-night-effects.md) |
| 6 | Predation interplay | Partially functional | [stage-6-predation-interplay.md](stage-6-predation-interplay.md) |
| 7 | Profit and repeatability | Not verifiable | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Top open issues

- **F1 (High):** walked guardian dog's own-herd control refresh is dead — `predationRisk` filters `guardian_dog` controls.
- **F2 (Medium):** `get_species_status` returns only a due count; chore ids/costs/enabling tools are only in `get_observation`.
- **F3 (Medium):** `collect_eggs` books already-accrued units; no saleable inventory is minted.
- **F4/F5/F6 (Low):** missed-chore notice has no named consumer; `herdIsNeglected` has no caller; chore interval is advisory.

## Now-fixed / resolved since the prior report

None confirmed. All six prior findings re-verified present in current `src/`. F5 refined (zero callers, not merely `careStatus`); F1 dead control-refresh comment unchanged. `observe-alerts.ts` changed only for `MACHINE_GROUNDED`, unrelated to F4.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: Medium 2, Low 3. Resolved since prior audit: F1.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.
