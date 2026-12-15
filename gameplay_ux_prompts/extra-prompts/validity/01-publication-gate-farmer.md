# Publication-gate farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/validity/01-publication-gate-farmer.md`. Focus: the Guided Farm / evidence experience of seeing whether the benchmark's own gates really gate.

## Player fantasy

You are the operator who signs off on a season's result. Before anything is published, you want to walk the gates yourself: does each check have real evidence behind it, or is the green light just paint? You get to be the skeptic who can finally relax - or the one who catches the missing verifier before the world does.

## Goals

- **Know the gate set**: see which checks exist, which are independent, and which are self-attested.
- **Assemble evidence from a real season**: the artifacts the gates consume should come from playing a fixed seed, not from a hand-written report.
- **Watch a verifier be wired**: an independent verifier result is injected, not assumed.
- **Deliberately remove one**: null a verifier result and see whether publication is actually withheld.
- **Read the release report**: the aggregate should say exactly why publication is denied when it is.
- **Publish or don't**: the attempt must genuinely fail closed through the player-visible path.

## Where it appears

- **Guided Farm / evidence view:** the Runs page release panel, the Compare view, the Integrity desk, and the run report's gate section.
- **Manual:** the release and validity tool forms - brief.
- **AI cockpit:** the run detail with gate ids and verifier states - brief.

## Core loop

1. **Notice** the release panel: gate rows, each with an id, a state and its evidence.
2. **Choose** a gate to expand: what it checks, who verifies it, and what would make it fail.
3. **Assemble** evidence from a finished seed-1 run.
4. **Probe**: null one verifier result (a deliberate test action, clearly labelled).
5. **Attempt** publication and read the denial with its reason.
6. **Restore** the verifier and see the release pass - or file the finding if it does not.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open the release panel | Runs > Release | Run | Gate rows with ids and states |
| Expand a gate | Release panel | Gate id | What it checks, verifier, evidence link |
| Assemble evidence | Release > Evidence | Run | Lists the artifacts a seed-1 run produced |
| Null one verifier | Release > Probe (labelled test) | Gate id | Simulates a missing independent result |
| Attempt publication | Release > Publish | - | Denied or published with the aggregate report |
| Restore and retry | Release > Restore | Gate id | Verifier back; publication re-evaluates |

- **Control notes:** the gate picker lists plain check names with their state, never bare ids; Publish is one primary button labelled with what it will do, and the probe is visually separate from it.
- **Bounds and defaults:** the probe defaults to the gate with the weakest verifier and is always marked "test"; the evidence viewer labels each artifact's source.

## Screens and panels

- **Gate table:** id, name, state (pass / fail / missing verifier / self-attested), evidence link, and a one-line consequence.
- **Verifier drawer:** who verifies, what result would satisfy it, and the current result.
- **Evidence viewer:** the run's artifacts listed with their source (produced by the run or supplied by hand).
- **Denial banner:** the aggregate reason with the list of missing gates - never a bare "cannot publish".
- **Empty state:** "No run selected. Finish a run to assemble its release evidence."

## Feedback and consequences

- **Before commitment:** the gate table states what is missing before a publish attempt.
- **After commitment:** either the published seal with the run reference, or the denial with the missing gate ids.
- **Warnings:** self-attested gates are marked; a hand-supplied artifact is marked.
- **Never hide:** a verifier that is absent, a gate that is cosmetic, or an aggregate that does not match its rows.
- **Deal before commitment:** the missing gates are summarised above Publish before the attempt, so the denial is never a surprise.
- **Receipt in place:** the attempt keeps its verdict in the panel - a published seal with the run reference, or the denial listing the missing gate ids - with the next step beside it.

## Progression and unlocks

- **New player:** sees only the published/unpublished state of their run.
- **Mid game:** gate ids and evidence.
- **Later:** the deliberate missing-verifier probe as a trust exercise.

## Failure and recovery

- "Publication is blocked: 3 gates are missing an independent verifier." -> Open the gate list.
- "This artifact was supplied by hand, not by the run." -> Re-run the season to produce it.
- "The aggregate says pass but gate V4 has no verifier." -> That is a finding, not a retry.
- Every denial keeps the run and its evidence intact.

## Workers and automation

None directly; the release is an operator action. Automation may run the season, but the release decision stays human.

## Accessibility and comfort

- Keyboard path through the gate table and drawers.
- Gate state is icon + text, never color alone.
- Numbers and ids are tabular and copyable.
- Reduced motion: no animation on the seal; a static stamp.
- Plain copy for verifier, gate and aggregate.
- 360 px: the gate table becomes one card per gate (name, state, consequence) with the id in a disclosure, and no horizontal scroll.
- Axe: the probe and Publish have distinct accessible names; the denial banner is a live region and focus moves to it after the attempt.

## Player mental model and learnability

- **Prerequisites:** a benchmark produces a score, evidence and a release; some checks are independent.
- **Likely misconception:** a green summary means everything passed. The gate table expands to prove each row.
- **First success:** expanding one gate and following its evidence to the artifact.
- **Teaching order:** what a gate is -> evidence -> verifier -> aggregate -> denial.
- **Safe practice:** the probe is a labelled test action on a practice run; nothing real is published.

## Usability risks

- **An aggregate hides a missing verifier** - prevention: every aggregate expands to its rows; recovery: the denial lists the missing ids.
- **A hand-supplied artifact passes as run evidence** - prevention: provenance labels on every artifact; recovery: re-run.
- **A cosmetic gate is mistaken for a real one** - prevention: mark self-attested gates distinctly; recovery: file a finding.
- **The seal is read as a score** - prevention: separate publication from ranking in copy; recovery: link to the run report.
- **A disabled Publish with no reason** - prevention: the button stays enabled and the attempt returns the denial, or the reason is written under it; recovery: the denial links each missing gate.
- **A green aggregate that hides a missing verifier** - prevention: every aggregate row expands; recovery: the gate list marks the row "missing verifier" in words.

## Emotional experience and pacing

- **Before:** skepticism, the healthy kind.
- **During:** diligence - opening gates, following evidence.
- **After:** confidence if the gates hold; concern and a clear next step if not.
- **Peak and ending:** the failed publication attempt is the peak (proof it gates); the ending is a clean release or a filed finding.

## Juice and feedback moments

- **Gate passes** (level 1): the row ticks with its verifier id; reduced motion: static tick; sound: none.
- **Publication denied** (level 2): a calm amber banner with the missing ids; reduced motion: static; sound: one low note, opt-in.
- **Release published** (level 3): a static seal with the run reference; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should a student ever see the validity gate set, or only the operator?
- How much evidence is too much for a human to read - what is the right summary layer?
- Should a self-attested gate be allowed to publish at all?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every gate row expands to its evidence and verifier.
- [ ] A missing independent verifier visibly blocks publication.
- [ ] A hand-supplied artifact is labelled as such.
- [ ] The aggregate report matches its gate rows.
- [ ] Gate rows lead with a plain-language check name; gate ids appear only in the expanded detail.
- [ ] A self-attested or hand-supplied artifact is labelled on its face and never counted as independent evidence.
- [ ] The publish attempt ends in an in-place receipt: the seal with the run reference, or the denial with the missing gate ids.
- [ ] At 360 px the gate table has no horizontal overflow, and axe is clean with a gate expanded and the denial shown.
- [ ] A test names the behaviour: null one verifier and assert publication is withheld with that gate named.

## Core dependencies (out of scope)

- The V1-V9 gate definitions and verifier contracts are engine/validity authority.
- Release tooling decides publication; the UI displays the verdict and its evidence.
