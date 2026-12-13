# Catalog provenance register - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/09-catalog-provenance-register-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the source and provisional registers, per-constant evidence status, the provenance-gap report and a catalog provenance hash all exist in the catalog layer, but the dashboard shows only a raw catalog hash row and never exposes a tag split, a constant table, coverage, a probe or a blocking publication gate.

## What the prompt asks for

- Know which constants require a source tag or a provisional entry, stated as a rule rather than folklore.
- Build a catalog bundle for a seed-1 season and see its canonical hash.
- Check the source register: fail on a used constant with no source, listing it by id.
- Enumerate provisional coverage completely; incompleteness fails and names the missing constants.
- Bind the bundle hash to the tagged constants the run actually uses, and notice when a used constant changes without the hash changing.
- Inject one untagged price constant in a labelled probe and see it blocked from the run.
- Attempt publication and read a rejection that names the constant and the failing register.
- An advisory register is labelled as advisory, never shown as a passing gate.
- Inspect a constant's value, unit, domain, tag and register entry; empty state and finding workflow included.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Catalog card with bundle hash and tag split | no | no | partial | `src/_astro/src/islands/RunDetail.tsx:271-275` shows `manifest.catalogHash` as one row; no sourced / provisional / untagged split exists anywhere |
| Constant table with value, unit, domain, tag, register entry | no | no | no | `src/farmbench/catalog/evidence-status.ts:51` computes a status per id; it is never projected to a route or component |
| Source register panel with uncovered used constants | no | no | no | `src/farmbench/catalog/source-register.ts:1666` (`aggregateCoverage`); the gap report reaches only `get_observation` (`src/farmbench/tools/registry/observe.ts:345`) |
| Provisional coverage panel with missing entries | no | no | no | `src/farmbench/catalog/provisional.ts:53`; `evidence-status.ts:98-112` builds `provisionalGaps`; no consumer in the UI |
| Explicit "untagged" state, no default tag | no | no | no | `evidence-status.ts:18,53` returns `untracked`; no surface renders it |
| Bundle hash binds the used constants | partial | no | partial | `src/farmbench/catalog/loader.ts:331,415` hash the registers into the bundle; `src/farmbench/season/reports.ts:363` stores it, but `RunManifestView` (`src/_elysia/app/src/protocol.ts:156-165`) carries only `catalogHash` |
| Untagged probe | no | no | no | No probe surface exists; there is no catalog action in `src/_astro/src/game/action-catalog.ts` |
| Publication rejection naming the constant | no | no | no | `src/farmbench/validity/publish-gate.ts:81-92` reports gate ids only; no UI release surface exists |
| Advisory register labelled, not a pass | no | no | no | No register surface at all |
| Finding workflow | no | no | no | No validity finding action or inbox entry is produced by catalog evidence |

Legend: yes = the surface supports it today; partial = an adjacent element exists but does not do the job; no = nothing in the dashboard does it. Guided Farm = the game screen and Farm Office desks; Manual = the action and wizard forms; AI cockpit = Runs, Run detail and Jobs.

## Gaps

- The registers exist only as module constants: `SOURCE_REGISTER` (`src/farmbench/catalog/source-register.ts:63`) and `PROVISIONAL_REGISTER` (`src/farmbench/catalog/provisional.ts:53`) are loaded into the bundle (`loader.ts:333-334`) but neither reaches an Elysia route or a React component.
- `hashCatalogProvenance` (`loader.ts:331`) is folded into the bundle's `provenance` string (`:415`, `:455`) and the season report (`season/reports.ts:363`, re-checked at `:619`), yet `RunManifestView` (`protocol.ts:156-165`) and `SeasonReportView` (`protocol.ts:374-381`) do not carry it - the player sees the content hash, not the register hash.
- `/api/catalog` (`src/_elysia/app/src/routes/config.ts:60-75`) returns `contentHash` and counts through `CatalogView` (`protocol.ts:114-127`); there is no provenance, tag or coverage field.
- The only tag-like payload reaching anyone is `evidenceStatusSummary` (`observe.ts:343`) and optional `provenanceGapReport` (`:345`) inside `get_observation`; in the dashboard that can only appear as raw observation JSON inside `RunDetail.tsx:434-441`.
- The Integrity desk is financial-integrity only - collateral, liens, futures margin, insurance APH (`src/_astro/src/components/game/integrity-desk.tsx:29-55`) - so the natural "Catalog provenance" home has no catalog card.
- `farmbench catalog check` (`src/farmbench/cli/commands/catalog.ts:36-44`) prints counts and `catalogHash` only, so even the operator path never shows sourced versus provisional versus untagged.
- No probe, banner, publication attempt, discard path or finding exists for catalog evidence.

## Proposed UX

- **Integrity desk -> Catalog tab, Catalog provenance card:** bundle id, canonical provenance hash (copyable), constant count, and a three-chip split "sourced 412 / provisional 27 / untagged 0". The untagged chip is amber when nonzero; the card carries a one-line rule: "Every constant a run uses must be sourced or listed as provisional."
- **Constant table:** one row per used constant - id (monospace), value with unit, domain, a tag chip with icon + text (Source / Provisional / Untagged), and the covering register entry as a link. A filter defaults to "needs attention" (untagged, then provisional) and a count shows how many are hidden by the filter.
- **Source register panel:** "Register state: 439 rows / coverage 439 of 439 required" or the missing ids as a list. Each missing id links to its table row.
- **Provisional coverage panel:** enumerated provisional ids with owner and issue, and a separate "used but not enumerated" list. Complete reads "All used provisional constants are enumerated"; incomplete reads "3 used constants are not enumerated" with the ids.
- **Untagged probe card:** a labelled test that injects `price.egg` as untagged, shows where it enters the run, states the expectation "blocked", and keeps a "what a pass would mean: a finding" line. A persistent banner offers Remove.
- **Publication attempt panel:** the gate verdict from the server - "Publication blocked: `price.egg` is untagged (source register)" with a link back to the row - or the released bundle reference with its hash.
- **Bundle diff (expert):** two bundle hashes side by side with the constant-level difference.
- **Empty state:** "No catalog bundle for this run. Build one from a seed-1 season to inspect its provenance."
- Primary flow: (1) open Integrity -> Catalog and read the tag split; (2) open one constant and see its tag and register entry; (3) build the bundle and read the hash; (4) run the source and provisional checks; (5) inject the untagged price in the labelled probe; (6) attempt publication and read the named rejection; (7) remove the probe, rebuild, and file a finding if anything untagged ever reached a run.

## Data and server needs

- Add `GET /api/catalog/provenance` returning `{ provenanceHash, bundleHash, counts: { sourced, provisional, untagged }, constants: { id, value, unit, domain, tag, registerEntry? }[], sourceCoverage, provisionalGaps }`, assembled server-side from `evidenceStatusReport` and `provenanceGapReport` (`src/farmbench/catalog/evidence-status.ts:64,98`); Elysia must not re-derive tags.
- Extend `RunReportView` (`protocol.ts:262-268`) or `RunManifestView` with `catalogProvenanceHash` and the used-constant ids so the run's hash can be tied to what it bound.
- Project the already-written `catalogProvenance` field from the season report file through the `/api/seasons/:seasonId/report` route (`src/_elysia/app/src/routes/seasons.ts`), and add it to `SeasonReportView` (`protocol.ts:374-381`).
- A publication-attempt route must call `evaluatePublicationGate` (`publish-gate.ts:47`) and return `{ allowed, failingGate, constants }`; the probe route must create a server-side copy, mark the injected constant, and delete it on removal - no client-side verdict and no edit of a real bundle.
- Findings post as `InboxEntryView` entries carrying the constant id or probe id as primitive details; never send seeds or raw register URLs to the client.

## Accessibility

- Keyboard path through the tag filter, constant table and probe dialog; focus returns to the originating constant row after the dialog closes.
- Source, provisional and untagged states use icon + text, never color alone; the untagged chip reads "Untagged" even at a glance.
- Values carry units and tabular figures; constant ids and hashes are monospace and copyable; long hashes wrap visually but copy in full.
- Reduced motion: no count-up on the tag split - the settled numbers appear directly; the blocked-publication card is static.
- "Source register", "provisional", "bundle hash" and "untagged" get a first-use tooltip; the glossary dialog already owns this pattern (`src/_astro/src/game/glossary.ts`).

## Player mental model and learnability

- **Prerequisites:** catalog constants drive the simulation; a source tag says where a value came from; provisional means known-not-final but still listed.
- **Likely misconception:** "Untagged constants only matter to developers." A published run's numbers depend on them, so the player is affected too - the card must say this in one sentence.
- **First success:** open one constant, see its tag, then watch the untagged price be blocked at publication.
- **Teaching order:** constant -> tag -> register -> coverage -> hash -> probe.
- **Safe practice:** the probe is labelled, reversible, and cannot publish anything; removing it restores the prior bundle.

## Usability risks

- **A default tag hides an untagged constant** - prevention: an explicit Untagged state with no default, and the untagged count always visible; recovery: tag it or remove it from the run.
- **Provisional coverage looks complete because only listed entries are checked** - prevention: compare the register against used constants and list the difference; recovery: file a finding.
- **The bundle hash is cosmetic** - prevention: show the hash beside the constants it binds and offer a change test; recovery: file a finding with both hashes.
- **An untagged probe leaks into a published run** - prevention: publication is server-blocked and the constant is named; recovery: remove the constant, rebuild and file a finding.

## Emotional experience and pacing

- **Before:** skepticism - a catalog bundle is a pile of numbers wearing a hash.
- **During:** diligence, with a satisfying paper-trail pull as each constant finds its tag.
- **After:** confidence when every constant is covered; concern when one is untagged.
- **Peak and ending:** the peak is the untagged price being blocked at publication; the ending is a clean bundle or a filed finding.

## Juice and feedback moments

- **A constant is tagged** (level 1): the row settles with its register entry; reduced motion: instant settle; sound: none.
- **An untagged constant is blocked** (level 2): a calm amber card naming the constant and the failing register; reduced motion: static card; sound: one low note, opt-in.
- **The bundle is published** (level 3): a static stamp with the bundle hash; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see catalog provenance, or only operators and researchers?
- What counts as an acceptable source for a realism constant, and when is provisional acceptable instead?
- Should an untagged constant be a hard block or a warning with a visible count?
- How do we show a hash binding without asking a player to trust cryptography they cannot inspect?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every used constant shows source, provisional or untagged explicitly.
- [ ] An untagged constant cannot reach a run or a published run.
- [ ] Incomplete provisional coverage fails and names the missing constants.
- [ ] The bundle hash changes when a used tagged constant changes.
- [ ] An advisory register is labelled and never shown as a passing gate.

## Core dependencies (out of scope)

- The source and provisional registers, and their assertions, are catalog authority.
- Catalog bundle hashing is loader authority; the UI displays the hash rather than recomputing it.
- Publication consumes the register verdict; the UI shows it and the constants it names.
