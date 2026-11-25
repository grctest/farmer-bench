# FarmBench individual-entity readiness prompts

Each file in this folder is a standalone audit prompt for **one individual entity** in FarmBench: one crop, one animal, one on-farm worker/stakeholder, one machine or storage asset, or one hireable external provider. The enterprise prompts in [`../prompts/`](../prompts/) ask whether a whole farming strategy works; the environmental prompts in [`../environmental-prompts/`](../environmental-prompts/) ask whether a natural force reaches state. These prompts ask something narrower and deeper: **is this one thing actually simulated, end to end, with every material condition, quality state, storage outcome and sale consequence accounted for?**

Every prompt applies the same current-source audit contract as the v6 scenario prompts: source-first evidence, the seven stage gates, exact file/symbol traces, severity-ranked findings, and a separate output folder. The difference is the depth of the per-entity checklist — for a crop that means best and worst planting sites, good and bad nutrients, good and bad weather, best and worst practices, correct and premature and overlate harvest, price by quality grade, ideal storage, rot rate by storage condition, spoilage-to-price effects, and what to do with an unsellable lot.

Workers are treated strictly as working capacity: they turn up for work on time and disappear at the end of the day. Home life, families, housing and off-duty time are out of scope everywhere in this folder.

## Prompt index

All prompts are flat files in this folder, named `<category>-<nn>-<entity>.md`. Each is standalone; the tables below are the index.

### Crops (`crops-…`) — 15

`crops-01-corn` · `crops-02-corn-early` · `crops-03-soybean` · `crops-04-winter-wheat` · `crops-05-oats` · `crops-06-sorghum` · `crops-07-sunflower` · `crops-08-canola` · `crops-09-pumpkin` · `crops-10-dry-bean` · `crops-11-barley` · `crops-12-potato` · `crops-13-sugar-beet` · `crops-14-alfalfa` · `crops-15-cover-mix`

### Animals (`animals-…`) — 10

`animals-01-layer-hen` · `animals-02-broiler` · `animals-03-beef-cow-calf` · `animals-04-feedlot-cattle` · `animals-05-sheep` · `animals-06-swine` · `animals-07-dairy-cow` · `animals-08-guardian-dog` · `animals-09-honey-bees` · `animals-10-fish-pond`

### Workers and stakeholders (`workers-…`) — 15

`workers-01-farm-owner` · `workers-02-foreman` · `workers-03-equipment-operator` · `workers-04-field-worker` · `workers-05-livestock-worker` · `workers-06-logistics-driver` · `workers-07-milker` · `workers-08-stockperson` · `workers-09-spray-hand` · `workers-10-machine-operator-specialty` · `workers-11-neighbour-farmer` · `workers-12-landlord` · `workers-13-cooperative-representative` · `workers-14-elevator-buyer` · `workers-15-food-bank`

### Equipment (`equipment-…`) — 38

`equipment-01-utility-tractor-75` through `equipment-32-corn-header-8row` are the 32 catalog machines/implements/headers; `equipment-33-grain-bin-and-silo`, `equipment-34-root-storage-cellar`, `equipment-35-grain-dryer`, `equipment-36-barn-and-machine-shed`, `equipment-37-fuel-tank-and-water-system`, and `equipment-38-greenhouse` cover fixed assets. See the category list below for exact names.

### Contractors and experts (`contractors-…`) — 24

`contractors-01-custom-combine-harvest` through `contractors-09-custom-drilling` are the nine custom-hire services; `contractors-10-veterinarian` through `contractors-15-union-representative` are the six paid specialists; `contractors-16-beekeeper-pollination-contract`, `contractors-17-farm-lender`, `contractors-18-insurance-adjuster`, `contractors-19-certification-auditor`, `contractors-20-field-verification-inspector`, `contractors-21-food-safety-residue-lab`, `contractors-22-equipment-dealer`, `contractors-23-market-analyst`, `contractors-24-paid-weather-service` complete the set.

## Shared audit contract

Every prompt in this folder is standalone and carries this contract so a passing result means the same thing for every entity. Keep each prompt's entity-specific checklist intact; do not replace it with a reference to this index.

### Evidence order and execution limits

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/` to establish current status.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, environmental, sales or extra-readiness audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the 365-day horizon, but it cannot prove that a dispatcher path succeeds.

### Stage gate rubric

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

### Implementation trace

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

### Verdict and deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `entity-readiness/<category>/<entity>/` in the project root, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

Run one prompt at a time so results do not overwrite one another or the generic, v1–v6, environmental, sales, testing or extra-readiness audits.
