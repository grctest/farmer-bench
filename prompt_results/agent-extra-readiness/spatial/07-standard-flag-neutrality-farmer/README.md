# Standard-flag-neutrality farmer — agent-readiness audit

**Lens:** explicit standard flags do not change `stateHash` or enable realism-only physics.

**Persona:** an AI agent running the same `--seed 1` farm with implicit defaults and with an
explicit spatial selection equal to `SPATIAL_DEFAULTS`, comparing `stateHash`, system order and
NAV. No live model provider was invoked and no tests/dispatcher probe were run (operator
instruction); all findings are source-verified through file/symbol pairs and live-caller chains.

## Verdict

**READY-WITH-CRITICAL-GAPS.** The narrow neutrality half works: an explicit override equal to
`SPATIAL_DEFAULTS` resolves to the identical config and hashes identically, and no flag adds or
drops a tick system. But **all three spatial flags are hashed without effect**: `gridEnabled:
false` / `zonesEnabled: false` / `cellM: 5` change `stateHash` while the zones and 1 m grid keep
running and NAV stays identical. That is the "different hash, identical NAV" seam, confirmed in
source. The agent can read the resolved config via `get_run_config`, but cannot pass an override
through any public tool.

## Findings by severity

| Severity | Count | Findings |
|---|---|---|
| High | 2 | F1 hashed-but-inert `zonesEnabled`/`gridEnabled`; F2 inert `cellM` + misreported provenance |
| Medium | 2 | F3 ignored `livestockDetail` selection; F4 unenforced hash comparability / advisory-only guard |
| Low | 2 | F5 config readable but not hinted; F6 doc/source drift |

See [findings-and-fixes.md](findings-and-fixes.md) for exact file/symbol fixes and the
**Resolved since prior audit** subsection.

## Stage documents (section 3 of the prompt)

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `get_run_config` is live; no tool passes an override; CLI has no spatial switch. |
| 2 | Ruleset parsing | [02-ruleset-parsing.md](02-ruleset-parsing.md) | `realism_v1` always stamped; `livestockDetail` ignored; ruleset guard uncalled. |
| 3 | Spatial resolution | [03-spatial-resolution.md](03-spatial-resolution.md) | Equal override resolves identically, but resolved values are not applied. |
| 4 | Hash neutrality | [04-hash-neutrality.md](04-hash-neutrality.md) | Equal defaults hash-neutral by construction; no test pins it. |
| 5 | Physics gating | [05-physics-gating.md](05-physics-gating.md) | Confirmed: all three spatial flags change hash, gate nothing. |
| 6 | System order | [06-system-order.md](06-system-order.md) | Frozen 16-slot order; no flag adds/drops a system. |
| 7 | NAV comparability | [07-nav-comparability.md](07-nav-comparability.md) | Equal NAV hides hash drift; no cross-attempt hash gate. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Hash/NAV observable; no neutrality artifact; flags are cosmetic. |

## Evidence labels

- **source-verified** — read in this checkout; every finding cites a file/symbol pair with its
  live-caller chain.
- **committed-artifact** — committed doc or test artifact (`lat.md/**`, `tests/**`).
- **runtime-probed** — none. The operator forbade tests and dispatcher probes; runtime behavior
  was not re-probed, so conclusions rest on static file/symbol evidence.
- **historical** — prior report in this folder, used only as a lead (see findings doc).

## Docs consulted

`lat.md/architecture.md`, `engine-support.md`, `spatial-realism.md`, `design-decisions.md`,
`simulation.md`, `tools.md`, `tool-catalog.md`, `tool-plumbing.md`, `scoring.md`,
`state-seams.md`, `spatial-internals.md`, `public-api.md`, `runner-scripts.md`,
`cli-and-operations.md`, `catalog.md`, `crops.md`, `livestock.md`, `validity-evidence.md`,
`precision-agronomy.md`, plus root `README.md`. No `plans/`, `deferred/`, `lat.md/tests/**` or
`lat.md/.cache/**` files were read.
