# UX lens for gameplay prompts

> Companion to [`theories/game-ux-theory.md`](../theories/game-ux-theory.md) and [`theories/juice-theory.md`](../theories/juice-theory.md). Read this before writing or reviewing a prompt in this library.

## Why a lens

These prompts are player-facing adaptations of engine-focused prompts. Without a lens, a prompt drifts back into describing mechanics. The lens keeps it asking the questions a player's experience actually depends on: what they understand, what they can do, what they feel, and what we do not yet know.

## The two stacks

### The UX pyramid

| Layer | Category | Meaning |
|---|---|---|
| Meaningful | Experience | Has personal significance |
| Pleasurable | Experience | Memorable, worth sharing |
| Convenient | Task | Works like I think |
| Usable | Task | Can be used without difficulty |
| Reliable | Task | Available and accurate |
| Functional | Task | Works as programmed |

The **convenient chasm** sits between convenient and pleasurable. Most products never cross it. A farming game must; a benchmark cockpit should not try.

### The gating funnel

1. **Learnability** - do players understand the rules and core mechanics? Do teaching scenarios work?
2. **Usability** - are the controls and UI supportive and easy to use? Can players use the mechanics?
3. **Emotional experience** - is the experience emotive as intended? Are pace, balance, and challenge in line with intent?

Diagnose downward. A learnability problem cannot be fixed with animation, and a usability problem cannot be fixed with a story beat.

## The ten questions behind every prompt

1. **Mental model:** who is the player mentally, and what do they already believe?
2. **First success:** what is the one satisfying thing they do first?
3. **Learnability:** what is taught, in what order, by doing or by reading?
4. **Hierarchy:** what is always visible, what is one layer down, what is withheld?
5. **Usability:** what are the three most likely mistakes, and what prevents or recovers them?
6. **Emotion:** what should they feel before, during, and after; what is the peak and the ending?
7. **Trust:** which numbers are settled, which are estimates, and how is that labeled?
8. **Juice:** which moments deserve emphasis, at what level, and what happens with reduced motion or sound off?
9. **Mode:** does Guided Farm, Manual, or the AI cockpit get its correct standard?
10. **Unknowns:** what do we not know yet, and what would answer it?

## Mode policy

| Surface | Pyramid target | Juice ceiling | Standard |
|---|---|---|---|
| Guided Farm | Usable → Convenient → Pleasurable → Meaningful | 3 at milestones, 2 default | Teach, delight, sustain |
| Manual | Functional → Reliable → Usable → Convenient | 1 | Precise, fast, quiet |
| AI cockpit | Functional → Reliable → Usable | 0-1 | Trust, observability, control |
| Evidence, replay, compare, reports | Functional → Reliable | 0 | Precision, inspectability |

Never average the modes. A delightful cockpit is a failure; a boring Guided Farm is a failure.

## Juice policy

- **The curve is an inverted U.** Both none and extreme juiciness underperform medium and high. Never default to extreme.
- **Levels:** 0 Ledger, 1 Instrument, 2 Farm, 3 Festival, 4 Extreme (research only).
- **Budgets:** one loud event at a time; calm during forms, previews, and decisions; celebrations only for rare, uncertain, player-caused, numerically shown events.
- **Juice is not spectacle.** It is redundant feedback that makes an interaction legible, alive, and satisfying. Explanatory juice beats decorative juice.
- **Redundancy is accessibility.** One event, several channels. Removing motion or sound must never remove meaning.
- **The numbers are sacred.** Count-ups end on the settled value and can be skipped. Estimates are labeled. Units are always shown.
- **Sound is opt-in.** Motion is optional. Meaning is not.

## Shared vocabulary

- **Estimate vs settled:** a projection is labeled as such and visually distinct from a final engine value.
- **Preview:** what will happen, before commitment.
- **Commit:** the confirmed dispatch.
- **Ticket:** the itemized receipt of a settlement.
- **Stale:** a quote or bid that can no longer settle a sale.
- **Mode:** Guided Farm, Manual, or AI cockpit.
- **Autonomy label:** `AI`, `AI-assisted`, `Human + advisor`, `Human`, `Hybrid`, `Practice, unranked`.
- **Withholding:** information deliberately not shown yet, with a reason and a reveal point.

## Filling the five lens sections

Every prompt ends with the same five sections before `## Acceptance criteria`. Each must be specific to the feature.

### Player mental model and learnability

What the student must already know, what they will wrongly assume, the first success, the teaching order, and where they can practice safely.

```markdown
- **Prerequisites:** ...
- **Likely misconception:** ...
- **First success:** ...
- **Teaching order:** ...
- **Safe practice:** ...
```

Bad: "The player should understand the UI." Good: "Students assume rain is the same as soil water; the field card must separate rainfall from the moisture profile."

### Usability risks

Two to three concrete mistakes, each with prevention and recovery. Include one trust risk when the feature shows numbers, prices, or status.

```markdown
- **<specific mistake>** - prevention: ...; recovery: ...
```

### Emotional experience and pacing

The target feeling before, during, and after; the peak; the ending; the feeling to remove.

```markdown
- **Before:** ...
- **During:** ...
- **After:** ...
- **Peak and ending:** ...
```

### Juice and feedback moments

Two to three moments worth emphasizing, with a juice level, reduced-motion fallback, and sound note. Use the level names and keep decision surfaces at level 1.

```markdown
- **<moment>** (level N): ...; reduced motion: ...; sound: ...
```

### Open questions

Two or three real unknowns that a designer or researcher would need to answer. Not rhetorical, not already answered by the prompt.

## Capability boundary

The solo developer is an AI coding agent. It can own design, implementation, analytical review, automated verification, instrumentation, and documentation. It can substantively contribute to accessibility engineering, taste and art direction, ethics analysis, and player-research design. It cannot provide direct sensory validation, real-player evidence, or hardware/platform testing. Prompts should not ask for playtests with real players; ask for heuristics, walkthroughs, self-tests, telemetry, and audits instead.

## Prompt review checklist

- [ ] Every lens bullet names something specific from this feature (a tool, entity, unit, screen, failure, number).
- [ ] No bullet could be pasted unchanged into another prompt.
- [ ] Existing sections are untouched.
- [ ] Each of the five headings appears exactly once, in order, before Acceptance criteria.
- [ ] Juice levels are within policy; no Extreme.
- [ ] Estimates, units, and mode/autonomy labels are addressed.
- [ ] No playtests or unavailable hardware are promised.
- [ ] Open questions are genuinely open.

## UI standards (UI1 and UI2)

The prompt library is also bound by the dashboard's own UI standards: [`theories/UI1.md`](../theories/UI1.md) (hierarchy, language, choice economy, honesty, verification) and [`theories/UI2.md`](../theories/UI2.md) (the tool-dialog constitution: controls, defaults, deal preview, receipt, accessibility). Apply them in three places:

- **Accessibility and comfort:** keyboard path, 360 px width with no horizontal overflow, 44 px touch targets, axe-clean (no serious/critical violations), names that match visible content, colour never the only carrier, 12 px minimum in play.
- **Usability risks:** a disabled option with an invisible reason; an estimate dressed as settled; a missing value read as zero; a dialog that traps the player with no Escape and no focus return.
- **Acceptance criteria:** no raw tool name, JSON or id on a player surface; every number bounded, unit-labelled and defaulted where safe; current state next to the choice; the deal visible before commitment; a receipt stage; one shell; a test that would fail if the behaviour regressed.

Prefer subtraction. The standard improves a prompt by making it demand less clutter, not more panels.

## References

- [`theories/game-ux-theory.md`](../theories/game-ux-theory.md)
- [`theories/juice-theory.md`](../theories/juice-theory.md)
- [`TEMPLATE.md`](TEMPLATE.md)
