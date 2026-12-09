# Guided Farm roadmap

Guided Farm is the intent-level human mode: the player picks chores from a game UI while the same scored `ToolSession`, dispatcher, round budget and validation run underneath. This roadmap records the next chunk of work after the v1 shell landed.

## Current v1 slice

- `/game` route with a three-way launch choice (Guided Farm, Manual, AI).
- Scored manual session creation with farm name, farmer name, horizon and blind seed.
- Farm HUD, ASCII-style field/herd/building grid, farm journal, first-week objectives.
- Declarative action catalog for core crop and animal chores, including lime, soil amendment, tillage, pasture, quarantine, breeding, livestock sales, herd diagnostics and housing.
- Confirm dialog with schema-derived controls, target summaries, dry-run preview, and dispatch.
- Plain-language result explanations and a filtered, persisted turn journal.
- Keyboard confirm (`Ctrl/Cmd+Enter`) and dialog close (`Escape`).
- Developer-only inspection of the underlying call in the action dialog and journal.
- Catalog unit tests against fixture turn contexts.
- Crop picker carries category, seed-rate quantity/unit, days to maturity and stand life.
- Suggested seed units from field acres × the catalog's first seed rate.
- Machine and operator inputs default to Auto-bind, with a manual picker when the schema exposes them.
- Dispatcher-backed autoplay test for a read, a phase advance, and a full no-op year.
- Metadata-rich entity options, grouped journal entries, focus-trapped action dialog, and a manual-mode escape hatch.
- A plan queue that batches several chores into one dispatcher round, with preview and reordering.
- Static “Today at the farm” suggestions derived from fields, herds, alerts, and deadlines.
- Tabbed journal for turns, inbox, alerts, and deadlines.
- Acre-scaled ASCII field tiles inside a farmstead layout.
- Pure `plan`, `suggestions`, `format`, and journal modules with unit tests.
- `GameScreen` split into `Hud`/`Objectives`, `ActionDialog`, `JournalPanel`, `PlanTray`, `SuggestionsPanel` and `SelectedEntity`.
- Phase-tinted HUD banner and a developer catalog-coverage report.
- Crop-toned farm tiles and a happy-dom component test.
- Primary sidebar navigation, brand-only header, and theme control in the splash and settings.
- Acre-weighted SVG farmstead treemap with crop-toned plots.
- Isometric farmstead splash scene.

## Remaining goals

1. Make the crop loop complete enough to play a full season without dropping into manual mode.
2. Make the animal loop complete enough to keep herds alive and productive.
3. Turn the journal into a trustworthy narrative of cause and effect.
4. Keep every action inside the existing scored-session contract.

## Workstream A: crop loop depth

- Add actions for tillage, seeding-rate choice, transplanting, pasture, lime, amendment and termination follow-up.
- Derive crop choices from the live catalog and show season, water need, and expected days to harvest in the picker.
- Show field state before and after: crop, stage, moisture, nutrients, pest pressure.
- Surface harvest grade and sale readiness after harvest.

Acceptance: plant, tend, harvest and sell a crop using only Guided Farm controls.

## Workstream B: animal loop depth

- Add actions for buy, quarantine, move, graze, breed, collect, treat, cull and sell.
- Derive species and head limits from the tool schema and housing capacity.
- Show feed, water, health, withdrawal and housing headroom before purchase.
- Add a herd detail panel with condition, production, and alerts.
- Make the journal explain withdrawals, mortality, and production changes.

Acceptance: buy a herd, feed and water it, collect a product, treat it, and sell or cull it without manual tool entry.

## Workstream C: journal and feedback

- Turn every envelope into a plain-language line with a suggested next step.
- Group the journal by day and phase, with a filter for crops, animals, money and everything.
- Show ignored arguments as "the farm ignored: ..." only when relevant.
- Keep a persistent per-session journal in local storage so a refresh does not erase the story.
- Add an “Inspect” affordance behind the developer toggle for every journal row.

Acceptance: after a failed action, a new player can read why it failed and what to try next without seeing a raw code.

## Workstream D: game feel and accessibility

- Animate field tiles on action completion and day changes, respecting reduced motion.
- Add keyboard shortcuts for opening an action, confirming, and advancing.
- Add a compact mode for smaller screens without hiding the action bar.
- Audit focus order, labels and contrast. (Dialog trapping is done.)

Acceptance: a keyboard-only player can complete a morning phase.

## Workstream E: automation and testing

- Unit-test the action catalog against fixture turn contexts: every action produces calls whose tools are available and whose required args are filled.
- Add stable `data-game-action` selectors for a later Playwright smoke suite.
- Add a coverage report of catalog actions versus the crop/animal tool inventory.

Acceptance: catalog tests run under `bun test`, and the autoplay run reaches day 7 without a harness error.

## Sequencing

```text
A (crops) -> C (journal) -> B (animals) -> D (feel) -> E (tests)
```

A and B can run in parallel once C's envelope-to-language mapping is stable. D follows the interaction model being settled. E lands with each workstream's acceptance test.

## Risks

- Hiding tool detail can hide consequences: mitigate with mandatory previews and the developer inspection dialog.
- Scored-only play is unforgiving: mitigate with hints, explicit round budgets, and batching guidance.
- Catalog drift: every action must resolve tool names and args from the live context, never a hardcoded schema copy.
- Game UI scope: keep the manual mode as the escape hatch and do not duplicate benchmark rules in the client.
