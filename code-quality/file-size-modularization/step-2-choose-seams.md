# Step 2 — Choose seams

Seams were chosen from the documented architecture, not from line counts. The authoritative
design sources are `[[lat.md/architecture]]` (catalog → engine → tools/runner →
providers/season; persistence below the engine), `[[lat.md/design-decisions#Design
decisions#Cycle-free module graph]]` (shared primitives in dependency-free leaf modules;
tick modules receive owner functions via context rather than importing back), and
`[[lat.md/api-barrels]]` / `[[lat.md/public-api]]` (external consumers bind to barrels).

## Existing seams to follow

1. **Per-group tool registries** — `src/farmbench/tools/registry/` already contains ~80
   small per-group files (`finance-credit.ts`, `finance-filings.ts`, `machinery-logistics.ts`,
   `info-common.ts`, …), all spread once into `TOOL_REGISTRY` at
   `src/farmbench/tools/registry.ts:130-188`. This is the pattern for `finance.ts` and
   `advanced-systems.ts`.
2. **Per-action livestock handlers** — `registry-livestock-husbandry.ts`,
   `registry-livestock-followups.ts`, `registry-livestock-parasites.ts`,
   `registry-livestock-depth.ts`, `registry-livestock-sales.ts` already split care/breeding,
   follow-ups, parasites, depth and sales. The four action handlers left in
   `registry-livestock.ts` are the remaining domain seam.
3. **Work-order hub/leaf split** — `registry-work-order-planting.ts`, `-harvest.ts`,
   `-lime.ts`, `-forage.ts`, `-activation.ts`, `-zones.ts` are leaves; the hub keeps shared
   primitives. `lat.md/tool-plumbing.md:35` and the source comment at
   `src/farmbench/tools/registry-work-orders.ts:69-70` explicitly require the zoned-terminate
   builder to stay in the hub "to avoid a hub/leaf import cycle; the split leaf imports the
   hub primitives".
4. **Data-array leaf precedent** — `src/farmbench/validity/calibration-bands-late.ts:1-10` is
   a pure move of band rows out of `calibration.ts` for the earlier 1,250-line gate; its
   header says "`CALIBRATION_BANDS` in `./calibration.ts` spreads this list".
   `calibration.ts:14-22` already re-exports the `calibration-coverage.ts` facet, showing
   the re-export style to preserve.
5. **Established leaf modules** named in `lat.md/design-decisions.md:59`:
   `engine/lease-shared.ts`, `engine/livestock-constants.ts`, `engine/labour-ramp.ts`,
   `engine/compliance-constants.ts`, `tools/registry/info-common.ts`. Shared primitives
   extracted during a split should go here (or into a new dependency-free sibling), never
   into a module that imports back.

## Per-file seam choice

### `tools/registry/finance.ts` (2,077)
Seam: **tool domain groups**, keeping `financeToolEntries` as the assembled array. The two
private helpers have narrow consumers — `upcomingNamedDeadlines` is used only at `:870`
(`project_cash_flow`) and `OWNER_ANCILLARY_HOURS_AVAILABLE` only at `:1809`
(`post_custom_offer`) — so they travel with their owning group (outlook and income). The
existing spreads of `financeCreditToolEntries`/`financeFilingsToolEntries` at `:273-274`
must remain in the hub in their current position: insertion order feeds `TOOL_REGISTRY` at
`registry.ts:144`.

### `engine/observe-views.ts` (1,929)
Seam: **observation phase / product**. The sales-slice block (`:189-756`) is already a
self-contained leaf with its own constants, budget pruning and type; it is consumed only by
`buildObservationTail` at `:1816`. The freeze forecast (`:759-789`) is consumed only by
`buildObservationContext` at `:950`. `buildObservationContext` and `buildObservationTail`
are separate exported phases joined only by `observe.ts:1053-1054, 1071-1072` and the
`ReturnType<typeof buildObservationContext>` parameter at `observe-views.ts:1542`. This is
a clean three-way seam; no function needs to be split (the 800-line function gate is not
violated).

### `tools/registry/advanced-systems.ts` (1,795)
Seam: **tool group**. Its 20 private tool constants are already independent; group them as
negotiation, options, forward contracts, ecosystem markets, supply shocks and reference
read-outs. `MAX_NEGOTIATION_FAIR_PRICE_CENTS` (`:69`) belongs with negotiation;
`PUBLISHED_CONTRACTOR_SERVICES` (`:72`) with the read-outs. The hub array at `:1774-1795`
is the only export and is consumed at `registry.ts:18, 182-184`, where
`get_delegation_status` is filtered out — that filter must survive verbatim.
Naming caution: `advanced-systems-negotiation.ts` already exists (imported at `:66`), so a
new negotiation module needs a distinct filename.

### `tools/livestock/registry-livestock.ts` (1,593)
Seam: **action handler**. `manageLivestock` (`:99-202`) dispatches through
`LIVESTOCK_ACTION_HANDLERS` (`:1576-1583`) to `feedLivestock` (`:289-565`),
`collectLivestock` (`:566-898`), `waterLivestock` (`:899-1212`) and `sellLivestock`
(`:1255-1574`). Product-unit helpers (`:204-278`) are shared by collect/sell and must stay
in a leaf imported by both. `cullQuoteForHerd` (`:1213-1246`) + `CULL_CLASS_DISCOUNT`
(`:1247-1254`) belong with sell. The four re-export groups (`:1585-1593`) stay in the hub
so `advanced-systems.ts:63` and `livestock.ts` keep their import paths.

### `runner/dispatcher.ts` (1,570)
Seam: **session lifecycle vs. envelope contract vs. invocation**. Public types
(`SessionPersistence`, `SessionOptions`, `ToolSession`, `ToolFailureData`, `ToolEnvelope`,
`isSuccessfulEnvelope`, `isFailedEnvelope`, `BatchCall`) and public functions
(`createSession`, `invokeTool`, `invokeToolCore`, `invokeBatch`, `sessionState`,
`sessionOperatorTelemetry`, `chargeSessionRound`, `availableTools`) are re-exported through
`public/ops-runner.ts:51-63` and pinned in `api-manifest.json` (1,000 exports). The safe
seam is to keep `dispatcher.ts` as the re-export hub and move implementations behind it,
with a dependency-free `dispatcher-types.ts` leaf so the graph stays acyclic.

### `validity/calibration.ts` (1,552)
Seam: **calculation vs. data vs. decision**. Revenue (`:24-135`), sweep (`:136-205`) and
band taxonomy (`:206-308`) are small; the two data blobs are `CALIBRATION_BANDS`
(`:309-1117`, with `...LATE_CALIBRATION_BANDS` at `:732`) and
`CALIBRATION_DEVIATION_REVIEWS` (`:1372-1445`). Validators/evaluators (`:1120-1289`),
`calibrationAcceptanceGate` (`:1295-1348`) and evidence (`:1447-1552`) are behavior and
should stay together. Caveat: `calibration-bands-late.ts:6` imports `CalibrationBand` as a
**type** from the hub — type-only edges are allowed by `scripts/check-import-cycles.ts`, but
the hub must keep re-exporting that type.

### `tools/registry-work-orders.ts` (1,547)
Seam: **operation**, but constrained. `createOperationWorkOrder` (`:172-384`) is the shared
primitive imported by five sibling leaf modules (`registry-work-order-planting.ts:59`,
`-harvest.ts:25`, `-lime.ts:14`, `-forage.ts:24`, `scheduler.ts:69`, `logistics.ts:71`) and
must remain in the hub. The terminate builder (`:71-152`) must also remain in the hub per
the documented one-directional import rule. The remaining fertilizer/spray/irrigation
bodies are extractable into leaves that import the hub primitive.

### `catalog/source-register.ts` (1,509)
Seam: **data vs. validator**. `SOURCE_REGISTER` (`:40-1314`) is 1,275 lines of pure data with
no imports; `REQUIRED_SOURCE_CONSTANT_IDS` (`:1321-1409`) is a second data list; the five
functions (`:1412-1509`) are generic over a `records` parameter. Split the two data arrays
into domain-grouped leaf files and keep a hub that concatenates them in byte-identical order
and retains the `// @lat` backlink at `:34`.

## Constraints that bind every seam

- `scripts/check-file-length.ts`: every new module must be `< 1,500` lines; the hub must not
  exceed its baselined count (shrinking is accepted).
- `scripts/check-function-length.ts:5-6`: 800-line cap, no exceptions — do not merge functions
  while moving them.
- `scripts/check-orphan-modules.ts:40-54`: a new **engine** module needs a non-barrel
  consumer (barrels `index.ts`/`public-engine.ts`/`engine/index.ts` and tests do not count),
  or an `@intentional-dead` marker.
- `scripts/check-import-cycles.ts`: no runtime cycles; type-only edges allowed.
- `scripts/check-architecture.ts:21-43`: engine files may not import `tools`, `providers`,
  `runner`, `observe` or `persistence`.
- `scripts/check-unused-exports.ts:55-61, 77-81`: the baseline key is `path:symbol`. Four
  baselined unused exports sit in the files under study — `runner/dispatcher.ts:chargeSessionRound`,
  `validity/calibration.ts:bandSource`, `:calibrateCatalogRevenue`, `:summarizeCalibration`.
  Moving one to a new path without wiring a consumer creates a **new** unused export and
  fails the gate until `bun run unused-exports --update` is committed.
- `scripts/check-file-length.ts:36-38`: `lat.md/**` is exempt from the size gate, so the
  documentation backlinks can be updated without affecting this audit's size numbers.
