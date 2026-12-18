# Graze-rest parasite-load farmer — agent-readiness audit (re-run)

**Lens:** graze days build paddock parasite load, rest days decay it, and the tracked load must
reach herd health/value to be a real force. Grazing-lease and fly-season prompts cover allocation
and insects, not pasture parasite accumulation.

**Persona:** an AI agent playing one fixed-seed 365-day season (4 phases/day, 1,460 ticks) through
the public tool surface, restricted to a rotational-grazing enterprise with a drench option. No
live model provider was invoked; no dispatcher/runtime probe was re-executed for this re-run
(see *Evidence labels*).

**Overall verdict: READY-WITH-GAPS (observability caveat raised).** The previously suspected
"persisted-but-never-read" seam is resolved: the Night herd tick consumes the paddock load for
intake, health, realized loss and a mortality share, and that health flows into NAV. Gain/decay
constants, nightly rest decay, paddock validation and the FEC→drench→withdrawal programme are
live. Four loop closures remain broken: the paddock parasite **readout is built but not exposed**
to the agent before allocation; load gain uses planned days and ignores head/actual intake; the
FEC draw ignores the paddock load; and drench never lowers pasture load. No paired grazing
counterfactual exists, so profitability of rotation is argued from the mechanic, not committed
evidence.

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Load/decay math and rotation gate exist, but the pre-allocation paddock readout is built and discarded — not on the public tool/observation surface. |
| 2 | Accumulation | [02-accumulation.md](02-accumulation.md) | `+0.05 × planned days`, capped at 1; head-independent and intake-blind. |
| 3 | Decay | [03-decay.md](03-decay.md) | `0.95` per rest day toward floor `0.01`; nightly clock, rotation rest and vacated-paddock rest all decay. |
| 4 | Health reach | [04-health-reach.md](04-health-reach.md) | Load reaches intake (yield/gain), health, realized loss and mortality on Night; health reaches NAV. |
| 5 | Profit | [05-profit.md](05-profit.md) | Heavy grazing is genuinely costly and drench withdrawal is enforced, but drench/FEC/rotation loop closures and paired evidence are missing. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact
file/symbol fixes, including the **Resolved since prior audit** subsection.

## Docs read (design intent)

Per the prompt, non-test `lat.md` docs were surveyed; the lens-critical ones were read in full:
`livestock-systems.md` (Housing and grazing; Welfare and husbandry; Preventive herd health;
Herd-work days; Aggregates), `livestock.md` (Herds; Detail levels), `weather.md` (Daily weather;
season length), `environmental-systems.md`, `scoring.md` (NAV and counterfactual evidence),
`tools.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `simulation.md` (Phase clock;
Tick ordering), `season-workflows.md`, `scheduler.md`, `design-decisions.md`, `architecture.md`,
`state-model.md`, `state-seams.md`, `invariants.md`, `land-water.md`, `nutrient-herd-detail.md`,
`core-primitives.md`, `public-api.md`, `cli-and-operations.md`, `community-welfare.md`,
`engine-support.md`, plus root `README.md`. `plans/`, `deferred/`, `lat.md/tests/**` and
`lat.md/.cache/**` were not read, per the prompt.

## Evidence labels

- **source-verified** — read in the current checkout (`src/` and docs); all findings below are of this kind.
- **committed-artifact** — a committed doc/artifact statement (used only as a historical lead).
- **runtime-probed** — executed here: **none**. The fixed-seed dispatcher probe was skipped by operator instruction; runtime behaviour was not re-probed, so all conclusions rest on static file/symbol evidence.
- **historical** — the prior report in this folder, read only as a lead; fixed items are re-verified below.

No tests or test commands were run; no source, catalog, config or `lat.md` doc was modified.
