# The multi-enterprise pivot farmer

Agentic-readiness audit for `prompts/extra-prompts/interaction/08-multi-enterprise-pivot-farmer.md`.
Re-derived on 2026-12-29 from the current `src/`, `lat.md/` and committed seed-1 references, with
fresh fixed-seed dispatcher probes (`seed: "1"`).

## Verdict

**Pass with findings — all findings implemented and verified (2026-12-31)** — a real-tool,
mid-season pivot is live, valid and correctly re-baselined.

- Concrete tools (`buy_livestock`, `manage_bees` establish, `buy_machine`, `buy_land`) are exposed
  to the agent pre-pivot, route through the dispatcher, and mutate state.
- `activeDomains` grows after the pivot (`apiary`, `bees`, `land`), `domainCapabilityMap` marks the
  new capability enabled/present, and the tick-system set is unchanged (13 named slots).
- The first whole-farm plan is persisted and queryable; a second same-year plan (`amend: true`)
  supersedes it as `FARMPLAN-0-2` (revision 1) and is what the observation returns.
- Post-pivot state passes `assertStateInvariants` and `assertDomainCapabilities` across multi-day
  tick advances.
- Originally flagged caveats (`bees` capability row, `land` activation domain, fieldless all-zero
  plan, `activeEnterpriseDomains` dead alias, `MAX_FARM_PLANS` pruning) are now resolved in code:
  see [findings-and-fixes.md](findings-and-fixes.md) "Implementation status".

## Evidence summary

| Check | Result |
|---|---|
| Prompt source anchors | 4 checked, 0 missing, all have live callers |
| Fixed-seed dispatcher probe (`seed: "1"`) | 3 probe scripts, all exit 0; domain growth + re-baseline observed |
| Tick-system set across pivot | 13 names identical pre/post pivot and after 4 simulated days |
| Invariant gate after pivot + ticks | `assertStateInvariants` PASS, `assertDomainCapabilities` PASS |
| Determinism | Two identical probe runs → hash `d86dd27b…2a4a46` |
| Relevant unit tests | 18 pass / 0 fail (`farm-plan`, `tick-completeness`, `tick`) |
| Year-scale live dispatcher year | Not run (see limitation in [verification.md](verification.md)); committed seed-1 reference used |

## Report contents

- [verification.md](verification.md)
- [01-orientation.md](01-orientation.md)
- [02-plan-baseline.md](02-plan-baseline.md)
- [03-pivot-via-real-tools.md](03-pivot-via-real-tools.md)
- [04-domain-growth.md](04-domain-growth.md)
- [05-system-set-invariance.md](05-system-set-invariance.md)
- [06-state-validity.md](06-state-validity.md)
- [07-re-baselining.md](07-re-baselining.md)
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Method

- **Evidence classes**: `source-verified` (symbol + live-caller trace), `runtime-probed` (fixed-seed
  `"1"` dispatcher probes), `reference-artifact` (committed seed-1 scripted year and tick bench).
- **Scope**: whole-farm plan → concrete-tool pivot → active-domain growth → system-set invariance →
  state validity → re-baseline → settlement evidence.
- **Guardrails**: no live model provider, no hand-edited state, only public tools/engine entry
  points; `src/`, tests, catalogs and `lat.md/` were not modified.

