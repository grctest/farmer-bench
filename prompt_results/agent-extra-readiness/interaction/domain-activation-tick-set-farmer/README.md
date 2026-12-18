# Domain activation vs. tick-system set — agent-readiness audit

**Lens (from the prompt):** adding an enterprise changes `activeDomains` but never
the tick-system set. The audit asks whether that narrow slice works end-to-end
through the public tool surface across a 365-day season — not whether the farm is
broadly profitable.

**Persona:** an AI agent running one fixed-seed (`--seed 1`) season through the
tool registry (no live model provider). It activates a new enterprise mid-season,
watches the active-domain set grow, advances ticks, and compares the tick-system
set against a baseline; then adds a second enterprise and re-checks, never
hand-editing state.

**Verdict: WORKING WITH MATERIAL GAPS.** The tick system set is assembled from
catalog options and is independent of active domains, and `assertSameSystemSet`
is genuinely invoked on every real tick. However, the documented capability
"enforcement gate" (`assertDomainCapabilities`) is **tautological** on every
reachable `FarmState` (it cannot throw), it is absent from the tool-commit path,
the capability map omits two active domains, and the observation fallback can
show a state-derived "systems" list that changes with activation. The static
system set itself does pass the assertion in the shipped catalog.

## Evidence policy

- **source-verified** — read directly in this checkout; every finding cites a
  `file#symbol` pair with its live-caller chain.
- **doc** — cited `lat.md` guarantee or root `README.md`.
- **historical lead** — the prior report in this folder was read as a lead only;
  its claims were re-derived from current source (see the status table in
  `findings-and-fixes.md`).
- **runtime probe: NOT RUN.** The prompt offers a fixed-seed `--seed 1`
  dispatcher probe as an acceptable evidence form; per operator instruction no
  tests or runtime probes were executed. "Runtime behavior was not re-probed";
  all conclusions are static file/symbol evidence. No live model/LLM API was
  invoked.

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `get_observation` shows `domains`, `capabilities`, and a **fixed** `systems` list in agent sessions; activation tools are registered, but no "establish bees" lever is advertised. |
| 2 | Domain derivation | [02-domain-derivation.md](02-domain-derivation.md) | `activeDomains` is a pure function of state presence; opening state already activates `farm`, `livestock`, `machinery`, `storage`. |
| 3 | Capability validation | [03-capability-validation.md](03-capability-validation.md) | Live facade callers exist, but `assertDomainCapabilities` can never fail and skips `farm`/`bees`. |
| 4 | Enterprise addition | [04-enterprise-addition.md](04-enterprise-addition.md) | `buy_livestock`, `manage_bees establish`, `buy_machine` all mutate real state; only apiary/bees grows the derived domain set from a clean opening. |
| 5 | System-set construction | [05-system-set-construction.md](05-system-set-construction.md) | `createStandardSystems`/`standardSystemNames` depend on catalog, never on `activeDomains`. |
| 6 | Tick-set assertion | [06-tick-set-assertion.md](06-tick-set-assertion.md) | `assertSameSystemSet` runs on every facade tick and every dispatcher phase advance; it is a self-consistency check, not independent coverage. |
| 7 | Comparability | [07-comparability.md](07-comparability.md) | One ruleset, one seed-addressed RNG, one catalog hash; pivot runs stay deterministic and comparable. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Domains are observable per observation, but no activation event is persisted; capability alerts are dead by construction. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings
and exact file/symbol fixes.
