# Catalog provenance register - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/09-catalog-provenance-register-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the register projection, its run-report protocol field and the evidence-card section exist with exclusive tags, an advisory label, the loader's hash, coverage and gap rows, but the untagged probe, a publication gate that consumes the register, the season-report projection, the release-panel catalog row and the finding workflow are absent, and the split is register-wide rather than scoped to the run.

## What the prompt asks for

- Know the rule: every constant a run uses is sourced or explicitly provisional, with no default tag.
- Build a seed-1 catalog bundle and read its canonical hash.
- Check the source register: fail on a used constant with no source and list it by id.
- Enumerate provisional coverage completely; incompleteness fails and names the missing constants.
- Bind the bundle hash to the tagged constants the run actually uses, and notice a used constant changing without the hash changing.
- Inject one untagged price constant in a labelled probe and see it blocked from the run.
- Attempt publication and read a rejection naming the constant and the failing register.
- Label an advisory register as advisory, never as a passing gate.
- Inspect a constant's value, unit, domain, tag and register entry; keep an empty state and a finding workflow.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Rule: sourced or explicitly provisional, no default tag | no | no | partial | partial - `src/_astro/src/components/play/evidence-card.tsx:113-118` states it; `src/farmbench/validity/catalog-provenance.ts:26-35,100-112` encodes the precedence |
| Catalog card with bundle hash and tag split | partial | no | partial | `src/_astro/src/components/game/farm-summary.tsx:165-176` shows only a catalog pin; `evidence-card.tsx:120-150` has the hash and four chips |
| Constant table: value, unit, domain, tag, register entry | no | no | partial | partial - `evidence-card.tsx:188-261`; `catalog-provenance.ts:136` carries a value only for provisional rows |
| Source register coverage with uncovered ids | no | no | partial | partial - `evidence-card.tsx:152-163`; `src/farmbench/catalog/evidence-status.ts:98-114` |
| Provisional coverage, used vs enumerated | no | no | partial | partial - `evidence-card.tsx:164-186`; the gap is retrieval-based (`evidence-status.ts:100-107`), not used-based |
| Explicit untagged state, never a default | no | no | partial | partial - `catalog-provenance.ts:100-112`; `evidence-card.tsx:139-146,250-255` |
| Hash binds the used constants, change test | partial | no | partial | `src/farmbench/catalog/loader.ts:331-337` hashes the whole register; `evidence-card.tsx:120-127` shows two hashes with no comparison |
| Untagged probe | no | no | no | No catalog probe action (`src/_astro/src/game/action-catalog.ts:874-881` is the only register verb, for poultry) |
| Publication rejection naming the constant | no | no | no | `src/farmbench/validity/publish-gate.ts:1-25,47-51` never reads the register; only caller is `src/farmbench/cli.ts:276` |
| Advisory register labelled, not a pass | no | no | yes | yes - `evidence-card.tsx:111,128-131`; `catalog-provenance.ts:192` |
| Release-panel catalog gate row | no | no | no | `src/_astro/src/components/play/release-panel.tsx:165-249` has gates, artifacts and not-stored notes only |
| Season report provenance | no | no | no | File carries it (`src/farmbench/season/reports.ts:87,363,619-623`); `src/_elysia/app/src/protocol.ts:442-449` and `src/_elysia/app/src/routes/seasons.ts:194-221` do not |
| Finding workflow | no | no | no | Only integrity-probe findings exist (`src/_astro/src/components/game/integrity-desk.tsx:1029-1032,1739-1755`) |
| Empty state | no | no | partial | partial - `evidence-card.tsx:124-127,323-328`; the "build one from a seed-1 season" copy is absent |

Legend: yes = the surface supports it today; partial = an adjacent element exists but does not do the job; no = nothing in the dashboard does it. Guided Farm = game screen and Farm Office desks; Manual = action and wizard forms; AI cockpit = Runs, Run detail and Jobs (the register renders on Run detail's Report card, `src/_astro/src/islands/RunDetail.tsx:590-624`).

## Gaps

- The card lives only on Run detail; the prompt's "Integrity > Catalog" home does not exist - the Integrity desk tabs are Boundaries, Records and Money (`integrity-desk.tsx:1217-1219`), and the desk is financial/probe evidence (`integrity-desk.tsx:25-47`).
- The split is catalog-wide, not run-scoped: ids come from the source register, provisional register and required set (`catalog-provenance.ts:144-154`), counts loop over them (`:167-174`), and the UI says "of N registered constants" (`evidence-card.tsx:147-149`). A run that used an untagged constant can still show "Untagged 0".
- "Provenance hash" is the current register hash computed per request (`catalog-provenance.ts:180`; `loader.ts:331-337`), not the run's stored bundle provenance; only the content hash comes from the run manifest (`evidence-card.tsx:124-127`). An old run is displayed under today's register.
- The value column only carries provisional values (`catalog-provenance.ts:136`); sourced rows render "-" (`evidence-card.tsx:242-248`), so "open a constant and read its value" fails for most rows.
- The constant table is a collapsed `<details>` (`evidence-card.tsx:188-195`) with no filter, no per-row action and no register link; rows are capped at 200 (`catalog-provenance.ts:85,190-191`).
- The provisional gap is "provisional source rows without retrieval evidence" (`evidence-status.ts:100-107`; copy at `evidence-card.tsx:164-168`), not "used constants missing from the enumeration"; coverage compares the required set to the register (`source-register.ts:1666`; `evidence-status.ts:109`), not to what the run used.
- `retrievalBacked` and `testId` are carried in the view (`protocol.ts:319`; `catalog-provenance.ts:54,72`) but never rendered.
- No probe exists: no catalog action (`action-catalog.ts:874-881`), no route, no banner, no remove path.
- No publication attempt: `evaluatePublicationGate` does not import the register (`publish-gate.ts:1-25`), and the release route and panel carry no catalog row (`src/_elysia/app/src/routes/runs.ts:674-700`; `release-panel.tsx:165-249`).
- The season report file stores and re-verifies the hash (`reports.ts:87,363,619-623`) but the API view and route drop it (`protocol.ts:442-449`; `seasons.ts:194-221`).
- No catalog finding action or inbox entry exists; the Manual has no catalog validity form and the AI cockpit has no job-level register result.

## Proposed UX

- **Integrity > Catalog tab** beside Boundaries/Records/Money (`integrity-desk.tsx:1217-1219`): a Catalog provenance card with the rule line, a copyable provenance hash, the run's recorded hash beside it, and four text chips (Source / Decision / Provisional / Untagged) with counts.
- **Run-scoped split first:** the run's own sourced / decision / provisional / untagged counts as the headline, with the whole-register split as a secondary line, so the player's answer is about their run and the catalog-wide number is context.
- **Constant table** open by default when attention is needed, with a "needs attention" filter (untagged, then provisional), a count of hidden rows, real value + unit + domain per row, and an expandable row showing register entry, test id and decision expiry (`catalog-provenance.ts:120-141`).
- **Source register panel:** required coverage as covered/required with missing ids linked to their rows; a second line for "used by this run but not covered".
- **Provisional coverage panel:** the enumerated provisional ids with owner and issue, then a separate "used but not enumerated" list; complete reads as a sentence, incomplete names the ids.
- **Untagged probe card:** a labelled test that injects `price.egg`, shows where it enters, states the expectation "blocked", keeps "what a pass would mean: a finding", and a banner with Remove that restores the prior bundle.
- **Publication attempt panel** in the Release card (`RunDetail.tsx:595-610`): "Attempt publication" returns either "Publication blocked: `price.egg` is untagged (source register)" with a link to the row, or the released bundle reference and hash.
- **Release-panel catalog row** (`release-panel.tsx:165-201`): state advisory, blocked or pass, with the constant ids; advisory must read "advisory - not a gate", never a green pass.
- **Finding workflow:** File finding from the probe or rejection; the inbox entry names the constant and links back to the row.
- **Season report row:** the stored hash with "matches the current register" or "differs" (`reports.ts:619-623`), projected through `seasons.ts:194-221`.
- **Expert diff:** two hashes side by side with the constant-level difference; truncation and "more not shown" stay honest (`evidence-card.tsx:190-194`).
- **Empty state:** "No catalog bundle for this run. Build one from a seed-1 season to inspect its provenance."
- Primary flow: open Integrity > Catalog and read the run split; expand one constant and read its register entry; check sources and provisional coverage; inject the labelled untagged price; attempt publication and read the named rejection; remove the probe, rebuild, and file a finding if anything untagged ever reached a run.

## Data and server needs

- Keep `CatalogProvenanceView` on `RunReportView` (`protocol.ts:296-332`; carried at `runs.ts:666`), but add the run's used-constant ids and a run-scoped split assembled in `src/farmbench/validity/catalog-provenance.ts` from the run catalog binding; Elysia must not re-derive tags.
- Show the recorded provenance hash from the run bundle/manifest beside the current register hash, labelling which is which, instead of presenting a freshly computed hash as the run's (`catalog-provenance.ts:180`).
- Add a publication-attempt route that passes register evidence into `evaluatePublicationGate` (`publish-gate.ts:47-51`) and returns `{ allowed, reason, failingRegister, constants }`; the gate must actually consume the register before "an untagged constant cannot reach a published run" is true.
- Add a probe route that copies the catalog server-side, injects the marked price constant and deletes it on removal - never edit a real bundle or decide in the client.
- Project `catalogProvenance` from the season report file through `seasons.ts:194-221` into `SeasonReportView` (`protocol.ts:442-449`).
- Post catalog findings as `InboxEntryView` entries with the constant or probe id as a primitive detail; never send seeds or register URLs.
- Add a read-only constant-inspection route (constant id -> tag, value, unit, domain, register entry) for the Manual form.

## Accessibility

- Keep the table's caption and column headers (`evidence-card.tsx:198-218`); add row expansion and a filter with a visible count of hidden rows.
- Keyboard path through the filter, table rows and probe dialog; focus returns to the originating row after the dialog or banner closes.
- Tags stay icon + text (`evidence-card.tsx:74-83`); untagged is not color-only (`:139-146`) and its warning styling must never be the sole signal.
- Hashes are select-all and break-all (`:120-127`), ids monospace, values and coverage tabular (`:154,242`); long hashes copy in full.
- Reduced motion: no count-up on the split; the blocked-publication card is static; no shake or flash.
- First-use tooltips for "source register", "provisional", "untagged" and "bundle hash" via the existing glossary pattern (`src/_astro/src/game/glossary.ts`); announce a rejection with `aria-live="polite"`.

## Player mental model and learnability

- **Prerequisites:** catalog constants drive the simulation; a source tag says where a value came from; provisional means known-not-final but still listed.
- **Likely misconception:** "Untagged constants only matter to developers." A published run's numbers depend on them, so the card must say in one sentence that the player is affected too.
- **First success:** expand one constant, read its tag and register entry, then watch an untagged price be blocked at publication.
- **Teaching order:** constant -> tag -> register -> coverage -> hash -> probe. The fourth tag, "Decision" (`catalog-provenance.ts:95-97,109`), is new vocabulary and needs its own explanation.
- **Safe practice:** the probe is labelled, reversible and cannot publish anything; removing it restores the prior bundle.

## Usability risks

- **The hash looks run-bound but is current and register-wide** - prevention: label it "current register hash" and put the run's recorded hash beside it; recovery: compare and file a finding when they differ.
- **"Untagged 0" while the run used an untagged constant** - prevention: run-scoped split before the catalog-wide one; recovery: file a finding naming the run.
- **The value column reads "-" as "no value"** - prevention: show the catalog value or say "value not projected"; recovery: open the constant's register entry.
- **The only per-constant evidence is collapsed** - prevention: open the table when untagged or provisional is nonzero and show a needs-attention count; recovery: expand and filter.
- **An untagged probe leaks because nothing gates** - prevention: publication consumes the register and names the constant; recovery: remove the constant, rebuild and file a finding.

## Emotional experience and pacing

- **Before:** skepticism - a run report is a pile of numbers wearing a hash.
- **During:** diligence, with a small paper-trail pull as each constant shows its register entry and the chips add up.
- **After:** confidence when the run split is clean; concern when one is untagged - but the current card cannot answer for the run, only for the register.
- **Peak and ending:** the intended peak is the untagged price blocked at publication, and the ending is a clean bundle or a filed finding; neither exists yet, so the experience ends at "browsed evidence".

## Juice and feedback moments

- **The register section appears** (level 0, evidence): static rows and chips; reduced motion: same; sound: none.
- **An untagged chip warns** (level 1): static amber badge with the text count; no pulse or count-up; reduced motion: same; sound: none.
- **Publication is blocked** (level 1, decision surface): a calm amber card naming the constant and the failing register; no shake, flash or blocking animation; reduced motion: same; sound: one low note, opt-in.
- **The bundle is published** (level 2 at most on a Guided Farm milestone, level 0 on evidence): a static stamp with the hash; skippable; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should the default view be run-scoped, catalog-wide, or both side by side?
- Is an untagged constant a hard block or a warning with a visible count?
- Should each run record its provenance hash so the card can never show today's register for an old run?
- What counts as an acceptable source for a realism constant, and when is provisional acceptable instead?
- Should students see catalog provenance, or only operators and researchers?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every used constant shows source, decision, provisional or untagged explicitly, and the split is scoped to the run.
- [ ] An untagged constant cannot reach a run or a published run; the publication attempt names it and the failing register.
- [ ] Incomplete provisional coverage fails and names the missing constants.
- [ ] The bundle hash changes when a used tagged constant changes, and the card shows the hash the run recorded.
- [ ] An advisory register is labelled and never shown as a passing gate.
- [ ] Removing the probe restores the exact prior bundle.
- [ ] A finding can be filed from the probe or the rejection and appears in the inbox.

## Core dependencies (out of scope)

- The source and provisional registers, and their assertions, are catalog authority.
- Catalog bundle hashing is loader authority; the UI displays the hash rather than recomputing it.
- Publication consumes the register verdict; today the publication gate does not read the register, and the UI shows what the gate returns.
- The used-constant set comes from the run's catalog binding in the run store, not from a client-side guess.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The card lives only on Run detail; the prompt's "Integrity > Catalog" home does not exist - the Integrity desk tabs are Boundaries, Records and Money (`integrity-desk.tsx:1217-1219`), and the desk is financial/probe evidence (`integrity-desk.tsx:25-47`). - likely addressed - verify (integrity and run-verify tabs (Boundaries/Records/Money))
  - The split is catalog-wide, not run-scoped: ids come from the source register, provisional register and required set (`catalog-provenance.ts:144-154`), counts loop over them (`:167-174`), and the UI says "of N registered constants" (`evidence-card.tsx:147-149`). A run that used an untagged constant can still show "Untagged 0".
  - "Provenance hash" is the current register hash computed per request (`catalog-provenance.ts:180`; `loader.ts:331-337`), not the run's stored bundle provenance; only the content hash comes from the run manifest (`evidence-card.tsx:124-127`). An old run is displayed under today's register.
  - The value column only carries provisional values (`catalog-provenance.ts:136`); sourced rows render "-" (`evidence-card.tsx:242-248`), so "open a constant and read its value" fails for most rows.
  - The constant table is a collapsed `<details>` (`evidence-card.tsx:188-195`) with no filter, no per-row action and no register link; rows are capped at 200 (`catalog-provenance.ts:85,190-191`).
  - The provisional gap is "provisional source rows without retrieval evidence" (`evidence-status.ts:100-107`; copy at `evidence-card.tsx:164-168`), not "used constants missing from the enumeration"; coverage compares the required set to the register (`source-register.ts:1666`; `evidence-status.ts:109`), not to what the run used.
  - `retrievalBacked` and `testId` are carried in the view (`protocol.ts:319`; `catalog-provenance.ts:54,72`) but never rendered.
  - No probe exists: no catalog action (`action-catalog.ts:874-881`), no route, no banner, no remove path.
  - No publication attempt: `evaluatePublicationGate` does not import the register (`publish-gate.ts:1-25`), and the release route and panel carry no catalog row (`src/_elysia/app/src/routes/runs.ts:674-700`; `release-panel.tsx:165-249`).
  - The season report file stores and re-verifies the hash (`reports.ts:87,363,619-623`) but the API view and route drop it (`protocol.ts:442-449`; `seasons.ts:194-221`).
  - No catalog finding action or inbox entry exists; the Manual has no catalog validity form and the AI cockpit has no job-level register result.
- **Verification:** 2026-12-13 wave audit (area plan wave status); spot-checked in source: the catalog provenance section with register hash and tag counts exists on Run detail (`release-panel.tsx:269-279`, `evidence-card.tsx:197-248`); the Integrity desk tabs are still Boundaries/Records/Money (`integrity-desk.tsx:1218-1220`), so the prompt's home is still missing.
