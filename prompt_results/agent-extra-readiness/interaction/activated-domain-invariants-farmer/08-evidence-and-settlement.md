# Stage 8 — Evidence and settlement

**Question (prompt §3.8):** does the fixed-seed probe show each active domain
validated, offered and automated at settlement, or is coverage cosmetic?

**Verdict:** WORKS (static) / NOT RE-PROBED
**Evidence:** source-verified; runtime-probed: **none**.

## Evidence policy

Per the operator's hard constraints, **the fixed-seed `--seed 1` dispatcher
probe was deliberately skipped**: no tests, no test harness, no live model or
provider API were run. Runtime behaviour was not re-probed for this rerun. All
conclusions below are static file/symbol traces with their live-caller chains;
no claim is made about an observed `--seed 1` run.

## What works (static evidence)

- **Validation at settlement is real.** `assertStateInvariants` runs at
  `src/farmbench/engine/tick.ts:117` (every tick),
  `src/farmbench/runner/dispatcher.ts:1620` (every committing tool result),
  `src/farmbench/engine/scheduler/index.ts:1578`, and on snapshot reads
  (`persistence/snapshot-storage.ts:354`, `run-store.ts:1054`,
  `run-manifest.ts:114`). A corrupt optional seam therefore fails at the phase
  boundary, not after settlement — matching `lat.md/invariants.md#Invariant hub`.
- **Night effects settle through real seams**, not notices: feed moves inventory
  into herd reserves, eggs become a graded lot, scraped manure moves into
  storage, drying settles a batch with a fuel ledger entry, and the irrigation
  rule creates/auto-activates a real `irrigate_run` work order
  (`src/farmbench/engine/automation.ts:691–737`; `automation-effects.ts` cases
  at :1010–1023). Night wear/maintenance/labour are posted to the ledger
  (automation.ts:271–314, :559).
- **Execution outcomes are recorded in canonical state** as
  `extendedSystems.lastAutomationNight.executions` (automation.ts:862–874) and
  mirrored into `AUTOMATION_EXECUTED` notices by the live scheduler caller
  (scheduler/index.ts:2316–2338). Reasons are explicit: `no_execution_seam`,
  `power_unavailable`, `no_enabled_rule`, `field_missing`, `above_threshold`,
  `asset_already_executed_tonight`.
- **The agent can observe activation and levers** through `Observation.domains`
  / `capabilities` / `opportunities` (observe.ts:4338, 4367–4368) and
  `get_profit_levers` (`tools/registry/profit-levers.ts:17–81`) — both reachable
  from the public tool surface.

## What is broken or missing

- **Coverage is not asserted by any committed artifact.** There is no script,
  test, or published table that, for a fixed seed, activates all eight real
  domains and records validator + opportunity + Night-effect rows. The
  existence of `docs/reference/scripted-year-baseline.json` does not fill this
  gap — it is a reference-year baseline, not a per-domain coverage table.
  Finding **F9**.
- **No active-domain record in run manifests.** Nothing in the run manifest or
  snapshot records the active-domain set as an auditable artifact; it is
  re-derived on demand by `activeDomains` (`src/farmbench/engine/active-domains.ts:11–35`).
- **Night-effect evidence is dashboard-only**, not an agent tool: the recorded
  execution log is absent from `get_automation_status`
  (`tools/registry/operations.ts:888–926`) and from `Observation`, and is
  projected only by `observe-views.ts#projectAutomationView` (:2711–2767).
  Finding **F3**.
- Because of F1 (manure lever), F2 (apiary/aquaculture automation) and F5/F6
  (capability/opportunity visibility), a strict coverage table would have empty
  cells even though no domain is wholly absent. Coverage is therefore partly
  cosmetic at the seam level.

## Fix pointers

- Add a committed, fixed-seed coverage driver that activates all eight domains
  through the public tools and emits
  `(domain, validator, opportunityId, nightEffectId|exemption)`; fail on an
  unexplained empty cell (F9).
- Add the active-domain set to the run manifest and expose the Night execution
  log through an agent-invocable tool (F3).
