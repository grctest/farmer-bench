# Catalog provenance register - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/09-catalog-provenance-register-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported, with the strongest current evidence in this batch.** The dashboard renders a real catalog-provenance register: a canonical hash, an exclusive sourced/decision/provisional/untagged split, coverage `covered / required` with missing ids, a provisional gap report, an uncovered-low-confidence list, a "Needs attention only" filter with a visible shown/total count, and a constant table with value, unit, domain, tag, register entry, test id and retrieval evidence (`src/_astro/src/components/play/evidence-card.tsx:206-424`). It is explicitly labelled "advisory evidence, not a gate" (`:225-228`), compares the current register hash with the run's catalog hash and says "file a finding when they differ" (`:236-253`), and states honestly that the run-scoped split, untagged probe and publication rejection are not published (`:298-303`). The release panel repeats the advisory hash/count/coverage view (`release-panel.tsx:270-292`). What is missing is the *probe and gate story*: no untagged-price injection, no rejection naming a constant, no hash-change test on a used constant, and the tag control/picker the prompt specifies does not exist because there is no editable surface.

## What the prompt asks for

- **Know the rule:** which constants require a source tag or provisional entry.
- **Build canonically:** a catalog bundle with a canonical hash for a seed-1 season.
- **Reject untagged:** the source register fails on a constant with no source.
- **Enumerate provisional:** provisional coverage is complete; incompleteness fails, not passes.
- **Bind the hash:** the bundle hash covers the tagged constants the run actually uses.
- **Probe untagged:** an injected untagged price constant is blocked from the run.
- **Reject publication:** the untagged constant cannot reach a published run.
- **Know if registers gate:** an advisory register is labelled, not shown as a pass.
- **Surfaces:** Integrity desk Catalog card, run-report Catalog section, catalog gate row; brief Manual/AI views.
- **Controls:** constant picker by plain name with id as secondary text, tag control defaulting to the existing register entry (never blank provisional), bounded probe price with unit.
- **Feedback:** untagged counts and missing coverage before Build; rejection names constant and register; receipt repeats pre-build numbers in the same order.
- **Accessibility:** icon+text tags, tabular values with units, copyable ids/hashes, 360 px constant cards, 44 px controls, axe clean with probe dialog open, names matching visible labels.

## Current UX support

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw field exists; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Catalog card with canonical hash | yes | partial | no | `CatalogProvenanceSection` hash and run catalog hash (`evidence-card.tsx:235-243`); `CatalogProvenanceView` (`protocol.ts:574-595`) |
| Exclusive tag split with counts | yes | partial | no | Sourced/Decision/Provisional/Untagged badges over total (`evidence-card.tsx:255-271`) |
| Coverage and missing entries | yes | partial | no | covered/required/percent and missing list (`evidence-card.tsx:273-284`) |
| Provisional gap report | yes | partial | no | provisional gap total, list, uncovered low confidence (`evidence-card.tsx:285-295`, `:305-314`) |
| Constant table with value/unit/domain/entry | yes | partial | no | Full table with test id and retrieval evidence (`evidence-card.tsx:345-419`) |
| Honest unavailable / untagged state | yes | partial | no | "source unavailable" and "No source or provisional entry covers this constant" (`evidence-card.tsx:392-404`) |
| Advisory, not a gate | yes | partial | no | "advisory evidence, not a gate" and register standing text (`evidence-card.tsx:225-228`, `:244-247`) |
| Register hash vs run catalog hash | yes | partial | no | Both shown with a finding instruction (`evidence-card.tsx:236-253`) |
| Needs-attention filter with counts | yes | partial | no | `Needs attention only` toggle and showing/total count (`evidence-card.tsx:316-329`) |
| Run-scoped used-constant split | no | no | no | Explicitly "not published — this projection is catalog-wide" (`evidence-card.tsx:298-303`) |
| Untagged injection probe | no | no | no | No probe control; probe families are gameplay actions (`integrity-plan.ts:334-376`) |
| Publication rejection naming a constant | no | no | no | "the publication gate does not consume the register today" (`evidence-card.tsx:298-303`) |
| Hash changes when a used constant changes | no | no | no | No test or surface proves binding; `standing` is advisory (`protocol.ts:595`) |
| Tag control defaulted to existing entry | no | no | no | No editable tag control exists; table is read-only (`evidence-card.tsx:371-415`) |
| Gate row on release panel | partial | partial | no | Advisory section exists but says "not a gate" (`release-panel.tsx:270-292`) |

## Gaps

- **Catalog-wide, not run-scoped.** The used-constant ids are not stored with the report (`evidence-card.tsx:298-303`), so the run's own tag split cannot be shown; the badge counts describe the whole register.
- **No probe or rejection.** An untagged price cannot be injected or blocked, and no publication attempt names a constant (`evidence-card.tsx:298-303`, `integrity-plan.ts:334-376`).
- **No binding proof.** The register hash and run catalog hash are compared, but no surface changes a used constant and shows the hash move; a cosmetic hash would look identical.
- **No picker or tag control.** The prompt's bounded picker and default-to-existing tag control have no surface; the table is read-only.
- **Rows lead with raw ids.** Constant ids are the first column in monospace (`evidence-card.tsx:371-378`), softened by tag/value beside them but not by a plain name.
- **No glossary terms.** Source register, provisional, bundle hash and untagged are undefined; the glossary defines gameplay terms (`glossary.ts:979-1002`).
- **AI job view silent.** No hash, tag counts or register results appear in `AIScreen.tsx`.

## Proposed UX

- **Keep the existing section as the register view; add a thin "Run use" strip** above it: "This run used N registered constants — S sourced, D decision, P provisional, U untagged", with the untagged count on by default and a link to the constant table. The catalog-wide split remains visible and labelled so the two scopes are never confused.
- **Constant picker:** by plain name with id as secondary text, prefilled from the constant under inspection; show its value, unit and domain beside the field. A tag select defaults to the constant's existing register entry, never blank "provisional".
- **Untagged probe:** a labelled control separate from Build/Publish — "Test: inject one untagged price constant" — bounded by the constant's domain, unit shown, expectation "blocked from the run". A persistent banner names the injected constant and Remove rebuilds the prior bundle.
- **Build / Publish attempt:** a single summary line above both — hash, sourced/decision/provisional/untagged counts, coverage and the verdict the attempt would produce. A rejection names the constant and the register that failed; the receipt repeats the same numbers in the same order.
- **Hash binding:** a "change a used constant" control on a copy shows the before/after register hash; if it does not move, that is a finding, not a green seal.
- **Receipt in place:** keep the hash, tag split and register verdict in the Catalog card until dismissed, replacing the current descriptive paragraph (`evidence-card.tsx:298-303`).
- **Primary flow:** open Catalog → read hash and scopes → toggle Needs attention → inspect one constant → inject untagged probe → attempt publication → read rejection → Remove → re-build → read receipt or file finding.

## Data and server needs

- Extend `CatalogProvenanceView` (`protocol.ts:574-595`) with a run-scoped used-constant split and the ids themselves; the engine/loader owns the mapping and the UI must not infer it.
- Expose an endpoint to build a bundle from a seed-1 season returning the canonical hash and register verdicts; expose a practice-scoped untagged probe returning the blocked constant and register name, plus Remove.
- Publish whether the register gates publication; today `standing` is advisory by contract (`protocol.ts:595`) and the gate does not consume it (`evidence-card.tsx:298-303`).
- Add a hash-binding check endpoint returning before/after hashes for a changed used constant on a copy; a non-changing hash is a finding.
- Attach findings to the run through the existing ledger (`integrity-plan.ts:647-...`).
- Privacy: constant ids and hashes are operator metadata, not secrets; pairing each id with a plain name satisfies "no raw id alone".

## Accessibility

- Keyboard path through constant table, Needs-attention toggle, picker, tag select and probe dialog; focus returns to the originating constant row.
- Source, decision, provisional and untagged states are icon + text, never colour alone; `untagged` is a word (`evidence-card.tsx:181-190`).
- Values carry units and tabular figures; constant ids and hashes copy in full — reuse `groupedHash` + Copy (`lens-library.tsx:32-35`, `:55-71`) for the hash.
- Reduced motion: no count-up on tag counts; settled numbers appear directly.
- First-use tooltips and glossary entries for source register, provisional, bundle hash and untagged.
- 360 px: constant table becomes one card per constant (name, value with unit, tag) with no horizontal scroll; tag, register and probe controls at least 44 px. Axe clean with the probe dialog open; each control's accessible name matches its visible label.

## Player mental model and learnability

- **Prerequisites:** catalog constants drive the simulation; a source tag says where a value came from; provisional means known-not-final but still listed.
- **Likely misconception:** "Untagged constants only matter to developers." A published run's numbers depend on them, so the player is affected too. The advisory label prevents reading the register as a gate.
- **First success:** open one constant, see its tag, then watch an untagged price be blocked.
- **Teaching order:** constant → tag → register → coverage → hash → probe.
- **Safe practice:** the probe is labelled, reversible and cannot publish anything.

## Usability risks

- **A default tag hides an untagged constant** — prevention: explicit untagged state, no default to provisional; recovery: tag or remove it.
- **Provisional coverage looks complete because only listed entries are checked** — prevention: compare register against used constants and list the difference; recovery: file a finding.
- **The bundle hash is cosmetic** — prevention: show hash beside bound constants and test a change; recovery: file a finding.
- **An untagged probe leaks into a published run** — prevention: publication blocked and constant named; recovery: Remove and rebuild.
- **Probe defaults to the wrong constant** — prevention: open preselected to the inspected constant with value and unit shown; recovery: change the picker — the banner always names the injected constant.
- **An untagged row disappears behind a filter and reads as zero** — prevention: untagged filter on by default with its count beside it; recovery: clear the filter and the row returns.

## Emotional experience and pacing

- **Before:** skepticism — a catalog bundle is a pile of numbers wearing a hash.
- **During:** a paper-trail pull as each constant finds its tag; the Needs-attention toggle keeps density low.
- **After:** confidence when every constant is covered; concern when one is untagged.
- **Peak and ending:** the untagged price blocked at publication; the ending is a clean bundle or a filed finding. Evidence stays level 0–1.

## Juice and feedback moments

- **A constant is tagged** (level 1): the row settles with its register entry; reduced motion: instant; sound: none.
- **An untagged constant is blocked** (level 2): a calm amber card with the constant and failing register; reduced motion: static; sound: one low note, opt-in.
- **The bundle is published** (level 2, milestone stamp): a static stamp with the bundle hash; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see catalog provenance, or only operators and researchers?
- What counts as an acceptable source for a realism constant?
- When is a provisional constant acceptable, and when must it be sourced?
- Should an untagged constant be a hard block or a warning with a visible count?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every used constant shows source, decision, provisional or untagged explicitly.
- [ ] An untagged constant cannot reach a run or a published run.
- [ ] Incomplete provisional coverage fails and names the missing constants.
- [ ] The bundle hash changes when a used tagged constant changes.
- [ ] An advisory register is labelled and never shown as a passing gate.
- [ ] No raw constant id or hash appears alone on a player surface.
- [ ] The hash and tag split are visible before Build/Publish and repeated after.
- [ ] The probe is keyboard reachable, closes with Escape and returns focus to the constant row.
- [ ] At 360 px there is no horizontal scroll and controls are at least 44 px; axe is clean.

## Core dependencies (out of scope)

- The source and provisional registers and their assertions are catalog authority (`src/farmbench/validity/catalog-provenance.ts`).
- Catalog bundle hashing is loader authority; the UI displays the hash, never recomputes it (`protocol.ts:570-595`).
- Publication consumes the register verdict; the UI shows it and the constants it names.
- Whether a register hard-blocks publication is server/CLI wiring, not a UI setting.
