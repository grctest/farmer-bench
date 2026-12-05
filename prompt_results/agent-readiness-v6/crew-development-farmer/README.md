# Crew-development farmer — audit index (55)

**Verdict: Partially functional.** Technical support: **Partially supported (source-verified)**. Economic viability: **Not established** — no persona probe was run; the committed reference year is unprofitable on seeds 1–3 (`README.md:3`, committed-artifact), and generic reference results do not prove this persona.

Persona/evidence frame: fixed seed `--seed 1` notionally, single ruleset (no `--ruleset`, `README.md:13`), 365-day / four-phase horizon, runtime **not re-probed** (no tests/scripts/providers per operator constraint). All material claims below are **source-verified** unless labelled historical/committed-artifact.

Common plumbing traced for every stage: `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:584`, duplicate names throw at `:641-650`), `providerVisibleTools` (`:771`), `exportToolSchemas` (`:837`), `availableToolsForState` (`:745`, phase + `available` + prerequisite), dispatcher `invokeToolCore` Night block and invariant gate (`src/farmbench/runner/dispatcher.ts:1207-1227,1673-1690`; handler state commits even on non-OK, so charged-but-failed paths persist by design).

| # | Stage document | Gate verdict |
|---|---|---|
| 1 | [01-orientation.md](01-orientation.md) | Partial — reads live, gaps in status surface |
| 2 | [02-specialties.md](02-specialties.md) | Partial — live in scheduler, cert-less for most ops (CW-02) |
| 3 | [03-certification-and-training.md](03-certification-and-training.md) | Partial — unified exam, cost-precheck drift |
| 4 | [04-spend-authority.md](04-spend-authority.md) | Partial — cap enforced (CW-01 resolved), principal/unit mismatch |
| 5 | [05-rosters.md](05-rosters.md) | Functional (source) — CW-03 resolved |
| 6 | [06-scores.md](06-scores.md) | Partial — three scores separate and live; reviewer forged-by-caller (Low) |
| 7 | [07-profit.md](07-profit.md) | Not established economically |

Top findings (see [findings-and-fixes.md](findings-and-fixes.md)): CW-02 (Medium, still open), spend-authority principal/proxy mismatch + missing `APPROVAL_REQUIRED` recovery hint (Medium), `train_worker` cert-branch cash precheck uses training cost not exam cost (Low), CW-01 resolved in current source (`AUTHORITY_EXCEEDED` above `MAX_SPEND_AUTHORITY_CENTS`), CW-03 resolved (unique duty-completion ids / same-day guard).

Method note: prior CW-* IDs preserved from prompt §6 notes as historical; status re-derived from current source, not assumed.
