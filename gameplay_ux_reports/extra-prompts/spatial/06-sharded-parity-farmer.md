# Sharded-parity farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/06-sharded-parity-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported in any actionable form. The only current trace is a single "Sharded parity" row in the Season recap, which prints one notice message if a `GRID_SHARD_PARITY` notice happens to be in the bounded notice slice (`src/_astro/src/game/season-recap.ts:647-719`). There is no comparison card, no two fingerprints, no shard-count note, no scope note, no match/differ/insufficient verdict, no pin-to-report and no finding flow. The grid drawer publishes field checksums and a world/cache identity (`src/_astro/src/components/game/grid-telemetry.tsx:189-219`, `447-451`), but those are per-field state, not a two-implementation comparison. The prompt's central promise — seeing the night close computed the same way twice — has no player surface.

## What the prompt asks for

- A check comparing two night-close implementations on the same input, explicitly not a farm feature or a worker-count experiment.
- Both fingerprints side by side, in a copyable, grouped form.
- The shard count stated as one, with the single-shard limitation beside the result.
- A scope note that the check is benchmark-only and does not change the farm.
- A verdict of match, differ or insufficient evidence, never a bare timing number.
- A way to pin a difference to the season report and file a finding with both values.
- A comparison card with input id, Reference and Parallel columns and a verdict banner.
- Empty state for seasons with no check yet, and a details disclosure with both full digests.
- Bounded note copy with a prefilled template, and a fingerprint copy action that announces "copied".
- Read-only interaction: the comparison runs automatically and the player reviews it; no worker-count control.
- Keyboard navigation across columns, static reduced-motion stamps and 360 px stacking.
- A season report entry stating what was compared, at what shard count, with what result.

## Current UX support

Legend: yes = the surface carries the requirement today; partial = a published value or generic surface exists but the core interaction is missing; no = no player-facing affordance.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Season-recap parity row | partial | no | no | `src/_astro/src/game/season-recap.ts:707-719` reads `GRID_SHARD_PARITY` notices; rendered at `src/_astro/src/components/game/season-recap.tsx:186-194` |
| Two fingerprints side by side | no | no | no | No digest pair in `src/_elysia/app/src/protocol.ts:4241-4271` or any frontend component |
| Match / differ / insufficient verdict | no | no | no | The recap row value is "reported"/"no event"/"unavailable", not a verdict (`season-recap.ts:709-714`); row states are `reported`/`not reported` (`11-23`) |
| Shard count and limitation | no | no | no | No shard field in the projection; nothing says "parallel path ran one shard" |
| Scope note ("does not change your farm") | no | no | no | No such copy; the closest honesty note is in the integrity desk (`src/_astro/src/components/game/integrity-desk.tsx:1019-1023`) and it is about NAV, not parity |
| Field/world checksums | partial | partial | no | `src/_astro/src/components/game/grid-telemetry.tsx:447-451` and `1042-1052` show short field and live checksums; source `src/_elysia/app/src/sessions/observation.ts:5037-5041` |
| Copyable grouped fingerprint | no | no | no | `shortHash` is used for display (`grid-telemetry.tsx:450`, `1045`) but there is no copy action on a parity result |
| Pin to season report / file finding | no | no | no | No pin or finding UI; `src/_astro/src/game/verification-panel.ts:98-152` covers field verification records, not parity checks |
| Empty state after a full day close | partial | no | no | The recap says "No parity event was recorded this season" (`season-recap.ts:716-719`), but there is no card-level empty state |
| Capped notice slice honesty | yes | no | no | `season-recap.ts:650`, `717-719` marks parity unavailable when notices were dropped |
| AI job view of both close paths | no | no | no | AI components show job list and logs only (`src/_astro/src/components/ai/job-list.tsx`, `log-panel.tsx`); no spatial field |
| Evidence detail with input id and both digests | no | no | no | No details disclosure carries a parity pair |
| Worker-count control absent | yes | yes | yes | No such control exists anywhere in the tree — the limitation is not stated, but no false control is offered |

## Gaps

- **A single notice is not a comparison.** `src/_astro/src/game/season-recap.ts:647-719` filters a notice code and prints one message; it never shows two values, so a player cannot tell whether the two paths agreed.
- **No verdict vocabulary.** The prompt requires match/differ/insufficient; the recap uses `reported`/`not reported` states with a message (`season-recap.ts:11-23`, `707-719`). A timing figure could be printed as a verdict with no guardrail.
- **No shard note.** The single-shard limitation is absent from every surface, so a "match" stamp would imply multi-worker parity the engine did not perform.
- **No scope note.** Nothing says the check does not change the farm; the only related honesty copy is `integrity-desk.tsx:1019-1023` about NAV residuals, a different comparison.
- **No pin or finding flow.** `verification-panel.ts:98-152` maps engine `finding` fields to Pass/Issue/Pending, but it is field verification, not a night-close digest pair; there is no bounded note template or character bound.
- **No verification source.** `src/_astro/src/game/release-evidence.ts:20-131` lists gate evidence the dashboard cannot show; nothing in that list is a night-close parity verdict, and the release report is not stored with a run (`release-evidence.ts:3-7`).
- **Capped notices can hide the only event.** The recap handles this honestly (`season-recap.ts:717-719`), but it means the UI cannot promise the check ran.
- **Evidence surface would be wrong if juiced.** Per mode policy, a comparison card must be level 0; there is no juice runtime in the tree, but a stamp animation would violate the evidence rule if added casually.

## Proposed UX

- **Night close check badge:** add it to the season summary next to Spatial evidence, with four states — no check yet, match, differ, insufficient evidence. Empty copy: "No night-close check for this season yet. It appears after a full day closes."
- **Comparison card:** two columns, "Reference" and "Parallel (1 shard)", each showing a short grouped digest with a copy button; beneath them, the input id in a details disclosure and a verdict stamp with both an icon and a word. Keep the card at juice level 0 — static emphasis only.
- **Scope and shard notes:** "This check compares two implementations on the same input. It does not change your farm." and "The parallel path ran one shard. This is not a multi-worker test." Both must appear wherever the verdict appears, including the pinned report entry.
- **Verdict banner:** "Night close matches" or "Night close differs" with a "File a finding" action; a timing-only result renders "Insufficient evidence — this is a timing number". No worker-count control is shown.
- **Pin preview:** before pinning, show exactly what will be written — verdict, both fingerprints, shard count — then confirm; the card itself remains the receipt with "Pinned to season report" shown in place, not a toast.
- **Finding note:** a bounded textarea with a prefilled "Reference and parallel differ on …" template, character count visible, and both digests attached read-only.
- **Details disclosure:** full digests, input id and a run-state note in plain words; copy announces "copied" through an aria-live region.
- **Four verdict states:** `not yet` (no full day has closed), `match`, `differ` and `insufficient evidence`. Each is a word plus an icon; "insufficient" is used when either digest is missing or the record is timing-only, so an empty string can never compare equal. The recap row (`season-recap.ts:707-719`) maps onto these states rather than printing a bare notice.
- **Finding flow:** the note editor shows the bounded character count, the prefilled "Reference and parallel differ on …" template and both digests as read-only text; submitting attaches them to the season entry and replaces the "File a finding" chip with "Finding filed — open". The digests are never editable.
- **Copy affordance:** each fingerprint row has a copy button with a visible "copied" confirmation announced politely; the full value stays in Details, the short grouped prefix on the card.
- **Pin behaviour on repeat:** pinning a second check names the earlier season entry it would replace and keeps both entries with their dates; no silent overwrite.
- **Evidence neutrality:** the card, the pinned entry and the AI job row all use the same verdict word and the same shard note; if any surface omits the shard note, it is a defect, not a simplified view.
- **AI cockpit:** a read-only job-detail row with both close paths, fingerprints, shard count and verdict, with no anthropomorphic copy or celebration.

## Data and server needs

- Publish a bounded night-close parity record on the observation: two digests, input id, shard count, verdict (`match`/`differ`/`insufficient`) and a scope note. Today `SpatialView` has only world/cache/checksum fields (`src/_elysia/app/src/protocol.ts:4241-4271`).
- Publish the record as a dedicated field, not a free-form notice, so a capped notice slice cannot hide the only comparison (`season-recap.ts:650`, `717-719`).
- Publish a pin/write endpoint for a season-report entry, or store the pinned record with the run; the release evidence pattern shows the dashboard currently cannot persist gate artifacts (`src/_astro/src/game/release-evidence.ts:3-7`).
- Publish a timing-only flag so the UI can render "insufficient evidence" rather than a verdict.
- No personal data is involved; digests are short by default and full values are opt-in details.

## Accessibility

- Hashes are monospace groups of four with a short readable prefix and a copy shortcut; `shortHash` already provides the prefix pattern (`grid-telemetry.tsx:447-451`).
- Match and differ carry an icon and a word, not only colour — the existing chip vocabulary (`integrity-desk.tsx:840-848`) is a good model.
- Keyboard moves across columns and rows; the copy action is available without a pointer, and focus returns to the trigger after pinning.
- Reduced motion keeps stamps static; sound stays opt-in. Per evidence policy this card should have no decorative motion at all.
- "Shard" is explained as "a slice of the night computation" on first use, linked from the shard note.
- At 360 px the two columns stack with no horizontal overflow and the copy/pin/file controls are 44 px targets; the existing grid tables use `overflow-auto` (`grid-telemetry.tsx:377`), so a new stacked card is required.
- Axe-clean on the check card; the verdict stamp's accessible name is "Night close matches" or "Night close differs", never a status code.

## Player mental model and learnability

- **Prerequisites:** the student knows the same calculation can be done two ways and that a fingerprint identifies a result.
- **Likely misconception:** "Parallel and reference are different math." The verdict corrects it: both must produce the same result, and the check is what proves it.
- **First success:** seeing two fingerprints match with the one-shard note beside them.
- **Teaching order:** what the night close is, two implementations, the fingerprint, the one-shard limit, the verdict, the pin.
- **Safe practice:** the check is read-only; there is nothing to break, so a practice season is optional.

## Usability risks

- **"Match" is read as "the farm is correct"** - prevention: scope note on every surface; recovery: link back to the season report.
- **A single shard is read as multi-worker proof** - prevention: the shard note appears wherever the result does; recovery: no multi-worker claim is ever made.
- **Trust risk: a timing number is published as parity** - prevention: only digests plus a verdict count as evidence; recovery: mark it insufficient.
- **The hash is unreadable** - prevention: short prefix plus copy; recovery: details view with both full values.
- **A "match" stamp appears while one digest failed to load** - prevention: a missing digest renders "unavailable", never an empty string that compares equal; recovery: re-run from the report.
- **Pinning silently replaces an earlier pinned check** - prevention: the pin names the season entry it will replace; recovery: the report keeps both entries with their dates.

## Emotional experience and pacing

- **Before:** skepticism about the invisible night arithmetic.
- **During:** comparing two columns and noticing the shard count; this is an instrument surface, not a delight surface.
- **After:** confidence when they match; concern when they do not, with a concrete next step.
- **Peak and ending:** the verdict stamp is the peak; the ending is a pinned check or a filed finding. Remove blind trust.

## Juice and feedback moments

- **Fingerprints match** (level 2): both columns stamp "match" and a soft line joins them; reduced motion: static stamp; sound: one clean tone, opt-in. Keep this at level 1 if the card sits in the evidence view.
- **Fingerprints differ** (level 2): an amber split line and a "file finding" chip; reduced motion: static; sound: a low note, opt-in.
- **Pinned to report** (level 1): the card snaps into the report list; reduced motion: instant; sound: none.

## Open questions

- Should players ever see raw hashes, or only the verdict with digests in details?
- Is a one-shard comparison worth showing at all, or should it render "insufficient evidence" always?
- Who acts on a mismatch in a single-player season, and what does "file a finding" mean to a student?
- Can the parity record be persisted with the run, or will it remain a transient notice?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The check compares two implementations on the same input and shows both fingerprints.
- [ ] The verdict is match, differ or insufficient — never a bare timing number.
- [ ] The single-shard limitation is stated wherever the result appears.
- [ ] The card states that the check does not change the farm.
- [ ] A difference can be pinned and filed with both values.
- [ ] No worker-count control is shown or implied.
- [ ] Fingerprints are readable grouped text with a short prefix and full value on demand, and the finding note is bounded and prefilled.
- [ ] The pin preview is visible before it is written, and the check card itself serves as the receipt.
- [ ] No raw run-state code, shard key or tool name appears on the card; the verdict is a word plus an icon.
- [ ] At 360 px the columns stack without overflow, controls are 44 px and axe is clean on the card.
- [ ] A test names the behaviour: a single-shard result always renders with the shard note, and a timing-only result renders "insufficient evidence".

## Core dependencies (out of scope)

- The night-close kernels, shard keys and the fingerprint function are engine-owned; the UI only displays a published verdict.
- The harness and publication of its sample are validity-owned; the release report is not stored with a run (`release-evidence.ts:3-7`).
- Multi-worker parity beyond one shard is an engine capability, not a UI choice.
