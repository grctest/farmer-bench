# Perennial orchard / vineyard farmer (long-horizon boundary test) — agent-readiness v6 audit

Scenario prompt: `prompts/scenario-prompts/17-perennial-orchard-vineyard-farmer.md`
Audit root: `prompt_results/agent-readiness-v6/perennial-orchard-vineyard-farmer/`
Mode: **source-only** (operator constraints: no tests, no full check chain, no live model
provider, no fixed-seed dispatcher probe). Every material claim is labelled
`source-verified`, `committed-artifact`, `historical`, or explicitly `not re-probed`.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** All nine block tools are registered once,
  provider-visible, phase-gated and reachable, and establishment, paid care, harvest
  recording, fruit settlement and capital exit each have a live handler and persisted
  state. But the persona's core loop (harvest → sell) is structurally unreachable within
  the 365-day horizon for apple, grape, peach and cherry: bearing ages are 4/3/3/5 years
  and a block can be at most one year old inside the run. The only profile that can bear
  in-horizon is the provisional strawberry, and one reachable sale refusal returns an
  unregistered code that the dispatcher converts into a `HARNESS_ERROR` attempt failure.
  No 365-day block-only run was executed, so no stage is claimed fully functional.
- **Economic result: Not viable for the named persona within the horizon.** A newly
  established apple/grape/peach/cherry block cannot produce a saleable crop before day
  365; its only in-run economics are care costs plus structure wear (holding basis) or a
  resale-basis exit. The committed reference year is a mixed scripted farm, not this
  persona, and is unprofitable on all three published seeds (`committed-artifact`:
  `docs/reference/scripted-year-baseline.json`: −23,045,970 / −27,508,202 / −16,597,981
  cents). Generic reference profitability does not establish persona profitability.

## Persona configuration (declared, not executed)

| Knob | Value | Basis |
| --- | --- | --- |
| Seed | `1` (declared) | Prompt example; **no run performed** |
| Ruleset | `realism_v1` | Source-fixed: `src/farmbench/engine/run-config.ts#resolveRunConfig` |
| Opening scenario | `standard` (canonical) | `src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID` |
| Opening clock | year 0, day 1, morning, tick 0 | `src/farmbench/engine/clock.ts#createOpeningClock` |
| Horizon | 365 days / 1,460 ticks | `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`; `lat.md/season-workflows.md#Planning` |
| Strategy | perennial blocks only (apple/grape/peach/cherry; strawberry as the boundary comparison) | Prompt §2 |

## Stage verdicts

| # | Stage | Verdict | Headline |
| --- | --- | --- | --- |
| 1 | Orientation | Source-complete; runtime not re-probed | Profiles/status/field-status/observation are registered reads that disclose bearing age, windows, costs, training factors and payback; no runtime probe was authorized |
| 2 | Establishment | Partially functional | Establishment is priced, ledger-posted and NAV-neutral; the cheapest block on the only opening field costs 24,000,000c against 10,000,000c cash + 5,000,000c line, and occupancy is only one-directional |
| 3 | Annual care | Partially functional | Prune is real and clears injury; thin can never improve the quality factor and locks the year |
| 4 | Yield path | Not functional for the named crops | `NOT_BEARING` all run for apple/grape/peach/cherry; only strawberry can harvest |
| 5 | Monetization | Partially functional | The sale path is engine-priced and lien-gated, but refusal codes are unregistered and become harness faults |
| 6 | Exit | Partially functional | Removal returns carried resale and is NAV-neutral; a same-year history row can make the exit be rejected as an invariant violation |
| 7 | Profit and boundary | Not viable | Bearing-age arithmetic proves the in-horizon harvest impossibility; holding-basis outcome is care + wear loss |

## Finding index

- **F17-01** (High, open) — bearing ages push first harvest past the scored horizon. See
  `04-yield-path.md` and `findings-and-fixes.md`.
- **F17-02** (resolved) — advisory yield history / `yieldScore` validation. Re-verified in
  `04-yield-path.md`.
- **PO-01 … PO-15** (new) — this audit's findings, ranked in `findings-and-fixes.md`.

## Deliverables

- `01-orientation.md` … `07-profit-and-boundary.md` — one document per section-3 stage, each
  with an evidence matrix and the full trace (schema, registration/availability, handler,
  engine mutation, scheduler/Night caller, persisted state/invariants, observation/alert,
  ledger/NAV settlement, exact symbols).
- `findings-and-fixes.md` — ranked findings with exact file/symbol fixes and positive and
  negative regression scenarios.
- `verification.md` — claim ledger, what was re-derived from current source, what was not
  re-probed, and the limits of this audit.

## Evidence classes

| Class | Meaning in this audit |
| --- | --- |
| `source-verified` | Read directly from current `src/farmbench` source in this checkout |
| `committed-artifact` | Dated repository artifact (reference baseline, tests, prior audit reports) read but not re-run |
| `runtime-probed` | **None.** No dispatcher probe was authorized |
| `historical` | Prior audit finding IDs preserved as leads, never as current status |
