# Catalog provenance register - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/09-catalog-provenance-register-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the dashboard already projects the source and provisional registers into an advisory constant table with exclusive sourced / decision / provisional / untagged tags (`catalog-provenance.ts:162-193`, `evidence-card.tsx:202-420`), but the projection is catalog-wide rather than run-scoped, there is no bundle build with a canonical hash, no register-check action, no untagged probe and no publication rejection naming a constant (`release-panel.tsx:285-289`).

## What the prompt asks for

- Know the rule: which constants require a source tag or a provisional entry, with the tag split visible for a run.
- Build a catalog bundle for a seed-1 season and read its canonical hash.
- Reject an untagged constant through the source register, listing every used constant the register does not cover.
- Enumerate provisional coverage completely; incompleteness must fail rather than pass.
- Bind the bundle hash to the constants the run actually used, and notice when a used constant changes while the hash does not.
- Probe by injecting one untagged price constant in a labelled test, then attempt publication and read the rejection that names it.
- Remove the probe, rebuild, and file a finding if anything untagged ever reached a run.
- Keep the register advisory-labelled: an advisory register is never shown as a pass.
- Surfaces: the Integrity desk's Catalog provenance card, the run report's Catalog section and the catalog gate row on the release panel; brief Manual forms; brief AI job detail with the bundle hash, tag counts and register results.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Run-scoped tag split and bundle hash | no | no | partial | The release panel shows catalog-wide counts and the current register hash as an advisory block (`release-panel.tsx:269-291`); the run-scoped split is explicitly not published (`evidence-card.tsx:294-299`) |
| Constant table with value, unit, domain, tag and register entry | no | no | partial | `CatalogProvenanceSection` renders id, tag, value, domain and register entry (`evidence-card.tsx:341-415`), but a constant's value is filled only from the provisional register (`catalog-provenance.ts:136`), so most sourced rows read `-` |
| Source register check listing uncovered used constants | no | no | partial | Coverage is computed against required ids only (`evidence-card.tsx:275-280`, `evidence-status.ts:98-114`); no per-run register check exists |
| Provisional coverage enumerated, incompleteness fails | no | no | partial | A provisional gap count and its ids are shown (`evidence-card.tsx:281-310`), but nothing asserts completeness against used constants |
| Build the bundle and see the canonical hash | no | no | no | `farmbench catalog check` prints counts and the catalog hash (`catalog.ts:14-42`); no bundle build is offered for a run |
| Bind the hash to what the run used | no | no | partial | The card puts the register hash beside the manifest catalog hash and asks the player to compare them (`evidence-card.tsx:232-249`); by its own copy the register hash is not one the run recorded |
| Inject an untagged constant (labelled probe) | no | no | no | No probe concept in the client, server or game surfaces |
| Publication rejection naming the constant | no | no | no | The advisory block states the publication gate does not consume the register today (`release-panel.tsx:285-289`; standing is advisory, `catalog-provenance.ts:59-63`) |
| Advisory register labelled, never shown as a pass | no | no | yes | "advisory evidence, not a gate" (`evidence-card.tsx:223`) and "advisory - not a gate" (`release-panel.tsx:273`) |
| File a finding tied to a constant | partial | no | no | The Integrity desk has a generic findings card (`integrity-desk.tsx:1154-1225`) fed only by NAV residual, cash difference and duplicate ids (`integrity-desk.tsx:1278-1284`) |
| Empty state for the register | no | no | partial | Only the constants table has one: "No catalog constants are registered for this run. Build one from a seed-1 season..." (`evidence-card.tsx:335-339`) |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- No run-scoped register: `catalogProvenanceRegister()` takes no run input (`catalog-provenance.ts:162-166`), and the UI says the run's used-constant ids are not stored in the report (`evidence-card.tsx:294-299`).
- The hash is not the run's: the card compares the current register hash with the manifest catalog hash and tells the player to file a finding when they differ (`evidence-card.tsx:236-249`); nothing binds a hash to what the run used.
- Sourced constants show no value: `constantView` reads `value` only from the provisional register (`catalog-provenance.ts:136`), so a sourced row renders `-` in the value column (`evidence-card.tsx:388-394`) and no domain range is shown.
- No register check action: `coverage.missing` is computed against `REQUIRED_SOURCE_CONSTANT_IDS` (`source-register.ts:1517+`, `evidence-status.ts:98-114`), not against the constants a run used; untagged constants are counted (`catalog-provenance.ts:167-174`) but never listed.
- Two different caps in two places: the server caps the constant list at 200 rows (`catalog-provenance.ts:85,190-191`) and the UI shows the truncation only inside the collapsed details summary (`evidence-card.tsx:330-332`), while the always-visible "hidden" count reflects only the client-side attention filter (`evidence-card.tsx:218,321-324`) - so "Showing 0 of 200 - 200 hidden" can be read as the whole gap when 50 more were never sent.
- Provisional coverage is a gap total, not a completeness assertion: `provisionalGapTotal` counts provisional constants without retrieval evidence (`evidence-card.tsx:281-310`), and nothing fails when a used constant is missing from the enumeration.
- No build, probe, publication attempt or receipt: the release panel says in prose that the run-scoped split, untagged probe and publication rejection are not published (`release-panel.tsx:285-289`).
- The Integrity desk - the prompt's named surface - has no catalog card: its tabs are Boundaries, Records, Money and Lens library (`integrity-desk.tsx:1346-1352`), and the catalog section lives only on the Runs report tab (`evidence-card.tsx:794-799`).
- The in-game Integrity desk is reachable through the office desk map (`office-dialog.tsx:270`), but the Guided Farm never sees a catalog tag, let alone a probe.
- No finding linkage: the findings card is fed by `probeFindings` from NAV residual, cash difference and duplicate ids (`integrity-desk.tsx:1278-1284`), never by a catalog constant or a register result.

## Proposed UX

One panel with three layers, reusing the existing `EvidenceDrawer` sheet (`evidence-drawer.tsx:48-54`) instead of adding screens.

- **Layer 1, always visible - bundle strip.** Bundle id, canonical hash with a copy button, and the exclusive split as four chips: `Source 64`, `Decision 5`, `Provisional 28`, `Untagged 2` of 99 registered constants. Beside it the standing chip "advisory - not a gate" and one verdict line: "This bundle would be blocked: 2 untagged constants." No number appears here for the first time in a rejection.
- **Layer 2, one click - constant table.** Grouped by tag, untagged filter on by default with its count on the filter itself, sorted untagged first. Each row: plain constant name, tag chip with icon, value with unit, and the id as secondary text.
- **Layer 3, drawer - constant detail.** The value, unit and domain range, the covering register entry, the test id and retrieval state, and a tag control that is a select defaulted to the constant's existing entry (never a blank "provisional"). The same drawer holds the source register panel and the provisional coverage panel as sections.
- **Actions row.** `Build bundle` (primary), `Check sources`, `Check provisional`, `Probe` (labelled test), `Remove probe`. Build and Publish sit under one summary line - hash, split and the verdict the attempt would produce - so the player compares before and after line by line.
- **Probe card.** The injected price constant, where it enters the run, the expectation ("blocked") and what a pass would mean ("a finding"). The banner names the injected constant at all times and `Remove` restores the exact prior bundle.
- **Publication attempt panel** in the release panel: either the rejection with the constant id and the failing register, or the released bundle reference. A published artifact is never edited by a later attempt.
- **Receipt.** After a build or a publication attempt the strip keeps the hash, the split and the register verdict that decided it, until dismissed, repeating the pre-build numbers in the same order.

Primary flow: Runs -> a finished run -> Report -> Catalog provenance -> read the bundle strip -> open an untagged constant -> tag it or leave it -> Build -> Check sources -> Probe -> Release panel publish attempt -> read the rejection -> Remove probe -> rebuild -> receipt.

## Data and server needs

- Extend `CatalogProvenanceView` (`protocol.ts:541-563`) with `bundleId`, `canonicalHash`, `runCatalogHash`, `usedConstantIds`, a sourced constant's `value` and `domainRange`, and per-register `registerCovered` / `provisionalEnumerated` booleans.
- Add `GET /api/runs/:runRef/catalog` (or extend `/api/runs/:runRef/report`, `runs.ts:632-681`) to return the run-scoped projection; `catalogProvenanceRegister()` gains an optional run-scoped constant list (`catalog-provenance.ts:162-193`).
- Add build / check-sources / check-provisional / inject-probe / remove-probe as POST endpoints or CLI jobs, with the probe restricted to a labelled test and never written into published evidence.
- Make publication consume the register verdict; today it explicitly does not (`release-panel.tsx:285-289`), and `standing` is fixed to `advisory` (`catalog-provenance.ts:59-76`).
- Keep constant ids and hashes in the payload (they are not seeds), and never send a secret value.

## Accessibility

- Keyboard path: the current constant rows are plain table rows (`evidence-card.tsx:367-411`); each row must become a focusable row action that opens the drawer and returns focus to the row on close.
- Tag states must be icon + text; today the tag chips differ only by Badge variant colour (`evidence-card.tsx:375-378`).
- Values use tabular figures with the unit always beside the number; ids and hashes stay copyable (`select-all` is already used, `evidence-card.tsx:233-238`).
- Reduced motion: the split and counts change instantly, with no count-up.
- Tooltips on first use for "source register", "provisional", "bundle hash" and "untagged".
- At 360 px the constant table becomes one card per constant (id, value with unit, tag) with no horizontal scroll; the current `overflow-auto` wrapper is the pattern to replace (`evidence-card.tsx:341`). Tag, register and probe controls are at least 44 px.
- Axe clean with the probe drawer open; every control's accessible name matches its visible label ("Remove probe" is not announced as "Delete"), and "untagged" is a word, not only a colour.

## Player mental model and learnability

- **Prerequisites:** catalog constants drive the simulation; a tag says where a value came from; provisional means known-not-final but still listed.
- **Likely misconception:** "Untagged constants only matter to developers." A published run's numbers depend on them, so the player is affected too.
- **First success:** open one constant, see its tag, then watch an untagged price be blocked.
- **Teaching order:** constant -> tag -> register -> coverage -> hash -> probe.
- **Safe practice:** the probe is labelled, reversible and cannot publish anything.

## Usability risks

- **A default tag hides an untagged constant** - prevention: an explicit untagged state with no default; recovery: tag or remove it.
- **Provisional coverage looks complete because only listed entries are checked** - prevention: compare the register against the used constants and list the difference; recovery: file a finding.
- **The bundle hash is cosmetic** - prevention: show the hash beside the constants it binds and test a change; recovery: file a finding. Today the shown hash is the register's current hash, not the run's (`evidence-card.tsx:245-249`).
- **An untagged probe leaks into a published run** - prevention: publication is blocked and the constant named; recovery: remove the constant and rebuild.
- **The probe defaults to the first catalog constant instead of the inspected one** - prevention: open preselected to the current constant with its value and unit shown; recovery: change the picker - the banner always names the injected constant.
- **An untagged row disappears behind a filter and reads as zero** - prevention: the untagged filter is on by default with its count beside it; recovery: clear the filter and the row returns. Today the filter defaults on only when untagged > 0 (`evidence-card.tsx:211`).

## Emotional experience and pacing

- **Before:** skepticism - a bundle is a pile of numbers wearing a hash.
- **During:** diligence, with a satisfying paper-trail pull as each constant finds its tag.
- **After:** confidence when every constant is covered; concern when one is untagged.
- **Peak and ending:** the peak is the untagged price being blocked at publication; the ending is a clean bundle or a filed finding.

## Juice and feedback moments

- **A constant is tagged** (level 1): the row settles with its register entry; reduced motion: instant settle; sound: none.
- **An untagged constant is blocked** (level 2): a calm amber card with the constant id and the failing register; reduced motion: static card; sound: one low note, opt-in.
- **The bundle is published** (level 3 at a season milestone; level 1 when read in the evidence view): a static stamp with the bundle hash; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see catalog provenance, or only operators and researchers?
- What counts as an acceptable source for a realism constant?
- When is a provisional constant acceptable, and when must it be sourced?
- Should an untagged constant be a hard block or a warning with a visible count?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every used constant shows source, provisional or untagged explicitly, with no default tag.
- [ ] An untagged constant cannot reach a run or a published run, and the rejection names it.
- [ ] Incomplete provisional coverage fails and names the missing constants.
- [ ] The bundle hash changes when a used tagged constant changes, and is shown beside that constant.
- [ ] The advisory register is labelled and never shown as a passing gate.
- [ ] No raw constant id, hash or JSON appears alone on a player surface; each is paired with a plain name, a unit and a copy action.
- [ ] Every constant value is bounded by its domain, unit-labelled, and the tag control defaults to the existing register entry rather than a blank.
- [ ] The bundle hash and tag split are visible before Build and Publish, and the receipt repeats them unchanged after.
- [ ] The probe is keyboard reachable, closes with Escape, returns focus to the constant row, and is axe clean at 360 px with 44 px targets.
- [ ] A test injects an untagged price constant and fails if it reaches a run or a published bundle.

## Core dependencies (out of scope)

- The source and provisional registers and their assertions are catalog authority (`source-register.ts`, `provisional.ts`, `evidence-status.ts`).
- Catalog bundle hashing is loader authority (`loader.ts:331-337,421-431`); the UI displays the hash rather than recomputing it.
- Publication consumes the register verdict; today it does not (`release-panel.tsx:285-289`), so making an untagged constant a hard block is a gate-policy decision.
