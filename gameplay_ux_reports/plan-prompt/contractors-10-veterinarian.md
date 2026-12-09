# Veterinarian - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-10-veterinarian.md` against the current FarmBench dashboard.

## Verdict

Partially supported. Vet consults (`manage_consultation`), scripts, husbandry and euthanasia tools exist in the engine, but the dashboard offers no clinic surface, no advice-versus-procedure split and no reply card, so the central lesson - "advice is not a cure" - is left to the player to infer from raw tool output.

## What the prompt asks for

- Ask a vet for advice (brief, fee, two-day reply) and separately book real procedures that change herd health.
- Make "advice is not a cure" unmistakable: a reply never heals anything.
- Teach triage: consult early, but do not consult a healthy herd the vet would refuse to treat.
- Keep money and welfare honest: fees post once, procedures have real effects, a healthy herd is refused, controlled actions need a script.
- Build a durable, visible vet relationship.
- Provide a two-tab clinic, a consult composer, pending/reply cards, a procedure sheet, a health log and a deliberate euthanasia confirmation.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See herd health and triage | partial | partial | no | `Feed/Water/Treat a herd` are chores in `action-catalog.ts`; herd tile shows species/head only; no health band |
| Ask a vet for advice | partial | partial | partial | `manage_consultation`/`request_consultation` is a specialist action in `GameScreen.tsx` -> "More tools"; `schema-form.tsx` in Manual |
| Separate advice from procedures | no | no | no | One generic form; no clinic tabs or product framing |
| Read a reply and act on it | partial | partial | no | Reply text lands in `inbox-card.tsx`; no Act / Second opinion / Dismiss card |
| Book a procedure | partial | partial | partial | `husbandry_task`, `euthanize_livestock`, `issue_vet_script`, `run_herd_diagnostic` are generic tools |
| Healthy-herd refusal | partial | partial | no | Enforced in the engine and returned as a code; `language.ts` has no vet-specific explanation |
| Script gate | no | partial | no | `issue_vet_script` is a separate tool; no locked-button path in the UI |
| Euthanasia confirmation | no | no | no | Generic form confirm only; no named-animal dialog |
| Vet standing | no | no | no | `reputation` is skipped by `records.ts` and never rendered |

## Gaps

- `Guided Farm`: no health card with "Ask a vet" / "Book a procedure" verbs, no clinic panel and no pending-consult card. Consults are hidden behind "More tools".
- `ActionDialog`: the brief field has no visible 12-character counter or quality hint, no budget chips (24 total / 6 per specialist) and no fee summary before submit.
- `InboxCard`: a reply is plain text; there is no suggestion chip, confidence, bias note or deep link to the procedure.
- No procedure sheet showing price, requirements (script, staff, tool) and effect preview; no script badge or "Requires a vet script" locked state.
- `euthanize_livestock` can be reached through a generic form without a heavy, named confirmation.
- `JournalPanel`: no health log of consults, replies, procedures and health deltas.
- `AIScreen`: no decision line separating "consult (advice)" from "procedure (effect)"; transcript lists tool names.

## Proposed UX

Add a **Vet clinic** with two tabs.

- **Ask for advice tab:** $250, 2-day reply, confidence meter, and a composer with topic fixed to health, a brief box (visible 12-character minimum, quality hint, examples), budget chips and a fee summary.
- **Book a procedure tab:** procedure list with price, effect, requirements and a script badge; a procedure sheet with "what it does", requirements, effect preview and confirm.
- **Pending consult card:** reply day, countdown, brief quality, and the note "Advice will not change herd health".
- **Reply card:** suggestion chip, explanation, confidence, bias note, and `Act on this` (deep link), `Second opinion`, `Dismiss`.
- **Health log:** every consult, reply, procedure and health delta, filterable, with costs.
- **Healthy-herd state:** "This herd is healthy - the vet won't prescribe treatment. Try a consult if you're worried."
- **Euthanasia:** a separate dialog naming the animals and total fee, with a held or typed confirmation; excluded from quick actions.
- **Standing:** a band in the clinic header and the Records directory.

Primary flow: notice -> triage -> choose advice or procedure -> confirm/wait -> read reply -> act or second opinion -> watch health recover.

## Data and server needs

- Add a `veterinary` projection to `TurnContext`: per-herd health score, word band, disease/quarantine flags, and a `consultations` list with specialist, topic, arrival day, suggestion, confidence, conflict, budget used and `enablingTool`.
- Add a procedure catalog view (price, effect, requirements, script gate) and the herd's pending script/withdrawal state.
- Include `counterparties` standing in the context (from `state.reputation`, currently skipped by `records.ts`).
- Add `ClinicView`, `ConsultView` and `ProcedureView` to `protocol.ts`; route the reply action through a typed deep link.
- Ensure consultation IDs appear in entity options so `apply_advice`/second-opinion forms can pick them instead of typing an id.

## Accessibility

- Health is a number plus a word (Healthy / Watch / Sick / Critical), never colour alone.
- Irreversible procedures require a typed or held confirmation and are excluded from quick actions.
- Money is dollars; the fee breakdown is a list, not a paragraph.
- Reply arrival is announced in a live region and reachable by keyboard from the alert.
- Reduced motion removes animal animations; the health delta text remains.
- The brief box has a visible character count and examples for students who freeze.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can get a vet reply and then run a real procedure without confusing the two.
- [ ] The reply visibly changes no health by itself, and a procedure visibly does.
- [ ] A healthy herd is refused with a helpful next step.
- [ ] Every procedure shows price, requirements and effect before confirmation.
- [ ] Fees post once and appear in the journal and a professional-fee line.
- [ ] The pending consult, its reply day and a "reply ready" notice are inspectable.
- [ ] Euthanasia cannot be triggered by a single casual tap.

## Core dependencies (out of scope)

- Disease progression, treatment efficacy, reproduction and the accuracy/bias reply model are engine-owned; the UX asks only that results and the advice-versus-procedure split are visible.
- The full drug formulary, dosage and script rules are core compliance systems; the UI reflects the gates that exist.
- Individual animal personalities or home-life stories are out of scope for this professional-service surface.
