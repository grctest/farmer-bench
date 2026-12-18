# Observation delta integrity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/11-observation-delta-integrity-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with one strong building block and one persistent gap. A "Since last turn" card renders only when a client-side delta is non-empty (`src/_astro/src/islands/GameScreen.tsx:944-962`), `computeFarmDelta` compares before/after snapshots truthfully (`src/_astro/src/game/feedback.ts:49-75`), and the Journal's Notices tab already discloses the engine cap beside the visible slice (`src/_astro/src/components/game/journal-panel.tsx:903-982`). The new `ticket-reconcile.ts` (`src/_astro/src/game/ticket-reconcile.ts:41-66`) shows the team can present a net-versus-posted mismatch side by side rather than silently accepting it. But the card expands to nothing, reconciles against nothing, never shows debt or net worth, has no id-level additions/removals, and no delta observation is reachable from the dashboard. This is an observability/evidence feature: the change card belongs in Guided Farm at level 0-1, while the inspectable delta ledger belongs in the AI cockpit and evidence views at level 0.

## What the prompt asks for

- A delta appears only when a notice, work order or cash figure actually moved.
- Notice and work-order count deltas match the added and removed ids in the visible change list.
- The finance delta equals the before and after fields exactly — cash, debt and net worth.
- An undefined value on one side never fabricates a delta; "unknown, not zero".
- An unchanged view yields no deltas; a new day yields the full view rather than a stale diff.
- Every delta expands to the rows behind it and can be reconciled against the full observation.
- The change card is three lines — notices, work orders, cash — each expandable with text signs.
- A reconcile view places the summary beside the full observation with mismatched fields highlighted.
- No-change, new-day and first-look states exist and are distinct.
- Acting from a delta uses the same preview, confirmation and receipt as acting from the full view.
- A capped notice list behind a count is disclosed.
- An unreconciled count or a receipt that disagrees with the updated card reads "not reconciled", never balanced.

## Current UX support

Legend: **yes** = a working player-facing surface exists; **partial** = raw data or a generic form exists but not the described experience; **no** = nothing renders it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Report real changes only | yes | partial | no | `computeFarmDelta` sets `changed` only when a field moved (`src/_astro/src/game/feedback.ts:61-74`); card renders only on `delta.changed` (`src/_astro/src/islands/GameScreen.tsx:944`) |
| Notice count matches ids | partial | partial | no | Notices appear only as `newMessages` count (`src/_astro/src/game/feedback.ts:17,89-92`); NoticesTab shows total, visible slice and engine cap (`src/_astro/src/components/game/journal-panel.tsx:929-940`) |
| Work-order count matches ids | no | no | no | `FarmDelta` has no work-order field (`src/_astro/src/game/feedback.ts:14-22`); night-close counts work orders but does not diff ids (`src/_astro/src/components/game/day-clock.tsx:94-101`) |
| Finance delta equals before/after | partial | no | no | Only cash is compared (`src/_astro/src/game/feedback.ts:54`); debt and NAV are displayed but not diffed (`src/_elysia/app/src/protocol.ts:1092-1094`) |
| Undefined never fabricates a delta | partial | no | no | Card skips a line when the delta is zero (`src/_astro/src/game/feedback.ts:77-114`); there is no explicit "unknown" state for a missing side |
| No-change / new-day handling | partial | partial | no | No card when nothing changed; a day change opens the recap modal (`src/_astro/src/islands/GameScreen.tsx:944,938-940`) rather than replacing the card with a full view |
| Expand to rows and reconcile | no | no | no | Card is one description sentence plus Dismiss (`src/_astro/src/islands/GameScreen.tsx:944-962`) |
| Three-line change card | partial | no | no | One sentence joins clock/cash/messages/alerts/deadlines (`src/_astro/src/game/feedback.ts:77-114`) |
| Plus/minus id detail | no | no | no | No added/removed id list is rendered in any client surface |
| Reconcile view | no | no | no | No summary-beside-full-observation sheet exists; `ticket-reconcile.ts` is a reusable pattern, not wired here (`src/_astro/src/game/ticket-reconcile.ts:41-66`) |
| Cap disclosure | partial | partial | no | Only on the Journal Notices tab, not the change card (`src/_astro/src/components/game/journal-panel.tsx:934-940,977-981`) |
| Receipt reconciles with card | no | no | no | Receipts itemise outcome fields (`src/_astro/src/components/game/outcome-banner.tsx:596-609`); no comparison with the card |
| Boundary receipt lines | partial | partial | no | `boundaryReceiptLines` emits count-only cash/alert/deadline lines (`src/_astro/src/components/game/day-clock.tsx:85-120`) |
| Decision/observation evidence ledger | n/a | n/a | partial | `decision-trace.ts` groups decisions and errors by domain with day ranges (`src/_astro/src/game/decision-trace.ts:175-246`) — a pattern for an AI-cockpit delta ledger |

## Gaps

- `src/_astro/src/game/feedback.ts:14-22` has no debt, NAV, work-order or id fields, so the card cannot reconcile finance or work orders even in principle.
- `src/_astro/src/islands/GameScreen.tsx:944-962` is a single sentence with a Dismiss button; there is no disclosure, no id list, no before/after and no link to the full observation.
- `src/_astro/src/components/game/day-recap-dialog.tsx:268-310` repeats the same `describeFarmDelta` lines with no reconcile and no "New day — full view" framing.
- `src/_astro/src/components/game/day-clock.tsx:85-120` is closer in spirit (cash, alerts, deadlines from a settled night) but remains count-only and never reconciles against ids.
- `src/_astro/src/game/feedback.ts:53` returns a zero delta when either snapshot is undefined; a missing "before" is therefore indistinguishable from "nothing changed", the exact trust failure the prompt warns about.
- A notice count can come from the engine total while the visible list is capped, and the change card does not say so; only `journal-panel.tsx:929-940` discloses the cap.
- `src/_astro/src/game/ticket-reconcile.ts:41-66` proves the mismatch-side-by-side pattern exists but is not used for delta reconciliation, so a receipt that disagrees with the updated card cannot be shown.
- No dashboard screen requests a delta-mode observation; the client delta is a separate, weaker computation from the server observation projection (`src/_elysia/app/src/sessions/observation.ts:1-40`).

## Proposed UX

Keep the Guided Farm change card small and quiet; put the full inspectability in the AI cockpit and evidence views. Reuse the farm desk, Journal, plan queue, `NoticesTab`, `ticket-reconcile.ts` and `decision-trace.ts` — no new desk.

- **"Since you last looked" card (Guided Farm):** replaces "Since last turn". Three lines — "Notices +3", "Work orders −1", "Cash +$420" — each a disclosure button with a text sign, not colour. Level 0-1: the three lines settle in; reduced motion: instant; sound: none.
- **Expanded line:** added ids in plus text and removed ids in minus text, each row a button that opens the notice or work order through the normal preview. Money shows before → after for cash, debt and net worth with the currency unit and explicit sign.
- **Reconcile view:** a two-column sheet, summary left and full observation right, mismatched fields highlighted and stamped "not reconciled" with a Report action. This adapts `ticket-reconcile.ts`'s side-by-side mismatch display; it stays at juice 0.
- **No-change state:** "Nothing changed since your last look at day 128, evening." with the timestamp of that look. Dismissing collapses the card; it returns on the next real movement.
- **New-day state:** at a day boundary the card is replaced, not appended, by the morning full view with a one-line "New day — full view" note; the previous summary stays reachable in the Journal timeline.
- **First-look state:** "No previous look yet. This is your first full view."
- **Unknown values:** "Debt: unknown — not zero" when one side is undefined, never a fabricated movement. A missing "before" snapshot is reported as "no previous look" rather than a zero delta.
- **Capped notices:** the count line states it comes from the engine total while ids come from the visible slice, and links to the Notices cap (`journal-panel.tsx:977-981`).
- **Acting from a delta:** opens the same action-dialog preview as the full view; the delta saves navigation only. The resulting receipt is compared with the updated card via the reconcile pattern, and a disagreement is stamped "not reconciled", never shown as balanced.
- **Manual:** an observation form with "compare with previous read", raw before/after panels, and a picker of earlier observations from the run.
- **AI cockpit:** a ledger of each delta field, before/after, ids added/removed and reconciled yes/no with a reason, reusing the `decision-trace.ts` grouping and `lens-library.tsx` verdict-badge vocabulary at level 0.

## Data and server needs

- Project the engine's delta observation with explicit nullability into `TurnContext` from `src/_elysia/app/src/sessions/observation.ts`, rather than recomputing a weaker client delta in `feedback.ts`.
- Publish per-field finance before/after (cash, debt, operating line, NAV) so the UI can say "unknown" for a missing side, and work-order added/removed ids rather than counts only.
- Publish `added`, `changed` and `removedIds` per record family, plus the notice cap and total.
- Return a day-boundary flag and the baseline "last look" timestamp so the client replaces the card instead of stacking a diff and can stamp the no-change state.
- Keep the per-session baseline on the server and expose a delta-mode observation as a documented read contract; the current client has no such call.
- Redaction/privacy: notice ids, work-order ids and finance figures are normal player data; seeds remain digest-only (`src/_elysia/app/src/baseline-evidence.ts:19`). Nothing here needs raw seeds.

## Accessibility

- The card is keyboard readable; each delta row expands with Enter or Space and is associated by `aria-expanded`/`aria-controls`.
- Additions and removals use plus/minus text, not colour alone.
- Money uses tabular figures, the farm's currency unit and an explicit sign: "Cash $12,400 → $12,820 (+$420)".
- Reduced motion removes the count-up and the `fb-rise` card entrance (`src/_astro/src/styles/global.css:216-217`); the settled number appears directly.
- "Delta" is explained as "what changed" on first use.
- At 360 px the card and reconcile view stack (summary above full view) with no horizontal overflow, and each delta row keeps a 44 px target.
- Axe reports no serious or critical violations with the reconcile view open; a row's accessible name reads "Notices, up 3" and matches its visible text plus sign.

## Player mental model and learnability

- **Prerequisites:** the player understands that a summary of changes is not the same as the full farm, and that it covers only "since last look".
- **Likely misconception:** "no delta means nothing happened." The timestamped no-change state and the new-day full view teach that the summary is windowed.
- **First success:** expanding a cash delta and matching it to the journal entries that caused it.
- **Teaching order:** cash → notices → work orders → reconcile → no-change → new day. Introduce one line at a time; the AI cockpit ledger is read-only throughout.
- **Safe practice:** practice mode; dismissing the card changes nothing and the full view is always one tap away.

## Usability risks

- **A phantom delta drives an action** — prevention: every delta expands to its rows and the reconcile view proves the source; recovery: the mismatch is highlighted and reported.
- **A real change is suppressed** — prevention: counts derive from the full observation and the reconcile compares both; recovery: the full view shows the change.
- **A capped notice list hides an id behind the count** — prevention: the count line says it comes from the total while ids come from the visible slice; recovery: the Notices cap link shows it.
- **Trust risk: an unknown value is displayed as zero** — prevention: "unknown — not zero" copy, no fabricated movement, and "no previous look" for a missing baseline; recovery: the before/after panel shows which side is missing.
- **Disabled-option risk: "Jump to item" is disabled when the source record was culled by the engine cap** — prevention: the row keeps the visible reason "id not in the visible slice — cap applied"; recovery: the Notices tab opens the capped list.
- **The new-day full view looks like another delta** — prevention: the card is replaced, not appended, and carries the "New day — full view" note; recovery: the previous summary stays in the journal timeline.

## Emotional experience and pacing

- **Before:** the returning-player question — what happened while I was away?
- **During:** quick, satisfying reconciliation of a short list on a quiet surface.
- **After:** trust when the numbers line up; focused suspicion when they do not.
- **Peak and ending:** the peak is a clean reconcile on a busy night; the ending is dismissing the card into the full morning view. Remove the feeling of having to audit the game manually.

## Juice and feedback moments

These are instrument and evidence surfaces; keep to level 0-1 per `src/_astro/src/game/juice.ts:11-16`.

- **Delta card appears** (level 1 in Guided Farm, 0 in AI cockpit): the three lines settle in with their text signs; reduced motion: instant; sound: none.
- **Reconcile succeeds** (level 1): the two columns align and mismatches clear with a static check; reduced motion: same static check; sound: none in the cockpit, opt-in soft tick only if a Guided Farm teaching variant is ever added.
- **New-day full view** (level 0-1): the card folds away and the morning desk opens; reduced motion: instant swap; sound: none.

## Open questions

- Should the change card persist until dismissed, or expire at the next phase boundary?
- How much detail belongs in the card before it becomes a second journal?
- Do students trust a delta more or less than the full view, and does that change after one mismatch?

## Acceptance criteria

- [ ] A student can read what changed without reading JSON or a tool name.
- [ ] Notice and work-order count deltas match the added and removed ids in the change list.
- [ ] The finance delta equals the before and after fields exactly, including cash, debt and net worth.
- [ ] An undefined value shows "unknown — not zero", never a fabricated zero movement; a missing baseline shows "no previous look".
- [ ] An unchanged observation yields no deltas, and a new day yields the full view rather than a stacked diff.
- [ ] Every delta expands to its rows and can be reconciled against the full observation.
- [ ] Acting from a delta uses the same preview and receipt as acting from the full view, and the receipt reconciles with the updated card.
- [ ] A capped notice list is disclosed beside the count.
- [ ] The AI cockpit ledger lists each field, before/after, ids and reconciled status at juice 0.
- [ ] At 360 px the card and reconcile view have no horizontal overflow and rows keep 44 px targets.
- [ ] Axe reports no serious or critical violations with the reconcile view open; plus/minus signs are text, not colour alone.

## Core dependencies (out of scope)

- The delta computation, its field set and the notice/work-order count semantics are engine-owned.
- The notice cap and full-count asymmetry are engine contract; the UI can only disclose them.
- Finance fields and settlement are engine outputs; the UI displays them and never recomputes a delta.
- If a delta-mode observation has no live caller outside tests, that is an engine/runner wiring fix, not a UI feature.
- The engine's per-record change lists must be published by the server before the client can render added/removed ids; this is not something the presentation layer can synthesize.
