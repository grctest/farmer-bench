# Crash-consistent write-ahead replay probe - gameplay UX prompt

> Adapted from `prompts/testing_prompts/55-crash-consistent-wal-replay-probe.md`. Focus: the Guided Farm recovery drill where the process dies mid-Night, the run directory is reopened, and the journal must replay exactly once.

## Player fantasy

You are the farmer who goes to bed and wakes up to a half-finished night. The game did not throw a tidy error - it died between two Night passes. The fantasy is *the farm remembers exactly what it finished*: you reopen the run, watch the journal replay, and every wage, upkeep, indemnity and ledger post lands once - no double charge, no lost night, no broken hash chain.

## Goals

- **Journal exists:** a Night pass writes a recoverable journal entry before it mutates committed state.
- **Exactly-once posting:** replay does not re-post a ledger entry, indemnity, wage or upkeep charge already committed.
- **No lost pass:** a pass interrupted before commit is applied once on replay, not silently skipped.
- **Chain validity:** state hashes, row hashes and the run manifest verify after recovery.
- **Replay determinism:** a fresh run from the same seed reproduces the recovered state exactly.
- **Learning goal:** the student can explain why reopening a run is different from undoing an in-memory error.

## Where it appears

- **Guided Farm:** a **Recovery desk** card that appears when a run is reopened after an unclean stop. It lists the Night passes in order, each with *committed*, *interrupted* or *replayed*, the journal entry that covers it, and the ledger lines it posted. The Integrity desk shows the manifest chain, and Replay shows the resumed season beside a clean run.
- **Manual:** the run-open and replay tools with the journal path and the resume tick.
- **AI cockpit:** the job view shows the crash point, the replay decisions and the posts it did or did not repeat.

## Core loop

1. **Notice** the recovery card: which Night pass was interrupted and what the journal already committed.
2. **Choose** to reopen the run and replay from the journal.
3. **Confirm** recovery; the preview lists the passes to replay and the charges already posted.
4. **Read** the result: each pass applied once, the ledger lines with their counts, and the chain verdict.
5. **Compare** with a clean run from the same seed; a duplicated or missing post is pinned as a finding.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Kill the process mid-Night | Recovery desk | pass to interrupt | Run stops uncleanly between passes |
| Reopen the run | Recovery desk | run directory | Journal read; recovery plan shown |
| Replay the journal | Recovery desk | - | Interrupted passes applied once |
| Inspect a Night pass | Pass row | - | Journal entry, committed state, posts |
| Verify the chain | Integrity desk | - | Hashes and manifest valid or first break |
| Compare with a clean run | Replay view | seed | Same state or first divergence |
| Inspect a post | Post ledger | row picker grouped by charge kind (wage, upkeep, indemnity, transfer) | The journal entry behind that charge |
| Pick the comparison seed | Replay view | seed field defaulted to the recovered run's seed, with a copy control | Same-seed comparison |

## Screens and panels

- **Night pass list:** one row per pass with its status, the journal entry id and the ledger lines it owns.
- **Post ledger:** each wage, upkeep, indemnity and transfer with its count, so a double post is visible as "2".
- **Journal entry viewer:** the write-ahead record with the tick, the pass and the state version it protects.
- **Chain panel:** state hash, row hashes and manifest seals, with the first invalid link named.
- **Replay comparison:** recovered versus clean run, tick by tick, with the first difference highlighted.
- **Empty state:** "No interrupted run to recover. A crash during Night will appear here."

## Feedback and consequences

- **Before commitment:** the recovery plan names the passes to replay and the charges already committed, so the student knows what must not repeat.
- **After commitment:** a recovery receipt with "applied once" per pass and the chain verdict.
- **Warnings:** a pass whose journal entry is missing is amber with "cannot replay safely".
- **Never hide:** a repeated charge, a skipped pass, or a chain break - each keeps its tick and amount.
- **The deal before commitment:** the recovery plan lists, before Replay, each pass that will be applied, each charge already committed that must not repeat, and the round cost of resuming, so the student approves a known night.
- **Receipt in place:** the recovery receipt stays on the desk with the seal, "applied once" per pass, the post counts, the chain verdict and a "Compare with a clean run" action; nothing about the night is left in a toast.

## Progression and unlocks

- **New player:** one Night pass interrupted before commit, replayed once.
- **Mid game:** an interruption after a wage post, where the double-post risk is real.
- **Later:** multiple passes, a broken chain scenario and the clean-run comparison.

## Failure and recovery

- "This Night pass has no journal entry, so it cannot be replayed. The run stays paused." -> pass row.
- "The wage was already posted. Replay skipped it rather than charging twice." -> post ledger.
- "This pass was interrupted before commit and has now been applied once." -> recovery receipt.
- "The manifest chain is broken at tick N." -> chain panel.
- "The recovered run differs from a clean run at tick N." -> replay comparison.
- Every failure leaves the run paused and inspectable, never half-resumed.

## Workers and automation

Night passes are automation, but recovery gives them no special trust: the recovery card shows which automated pass was replayed and which charge it owned. The player sees who was paid, what was skipped and why, and can compare against a clean run before resuming play.

## Accessibility and comfort

- Pass status is icon + word + color, and charge counts are written as "posted once" or "posted twice".
- Hashes are monospaced and the chain panel exposes "valid" or "broken at N" as text.
- The recovery plan is keyboard reachable, and the post ledger can be copied.
- Reduced motion: pass rows settle without a progress sweep; sound is opt-in.
- **Keyboard path:** recovery card -> pass list -> Replay -> receipt -> post ledger -> chain panel -> compare; Escape dismisses the comparison and focus returns to the Replay button with the run still paused.
- **Small screen and names:** at 360 px the pass list and post ledger scroll in their own panes, charge counts read "posted once"/"posted twice" as text, no row forces horizontal scroll, and axe stays serious/critical clean with the recovery receipt open.

## Player mental model and learnability

- **Prerequisites:** the student knows Night charges money and that a run is saved to a directory.
- **Likely misconception:** "reopening the game undoes the night". The correction is the journal: committed posts stay, interrupted passes replay.
- **First success:** recovering a run and seeing the wage posted exactly once.
- **Teaching order:** journal entry -> exactly-once post -> no lost pass -> chain validity -> clean-run comparison.
- **Safe practice:** a scratch run directory where the crash is simulated and the real season is never touched.

## Usability risks

- **A double post hides in a long ledger** - prevention: each charge shows its count and repeats are highlighted; recovery: open the post's journal entry.
- **A lost pass looks like a finished night** - prevention: every pass has a status and an interrupted pass cannot show "committed"; recovery: the clean-run comparison.
- **Trust risk - the chain looks valid because only the last seal is checked** - prevention: the chain panel verifies every link; recovery: the first break is named.
- **Recovery is mistaken for a rollback** - prevention: the card says "replay, not undo" and shows committed posts; recovery: the comparison view.
- **A missing journal entry reads as "nothing to post"** - prevention: a pass with no entry says "cannot replay safely", never a zero charge; recovery: the pass row and the paused run.
- **The resume control is disabled with no visible reason** - prevention: Resume stays disabled with "chain not verified" or "comparison pending" in text under it; recovery: the chain panel names the first break.

## Emotional experience and pacing

- **Before:** unease after an unclean stop.
- **During:** careful attention as the journal is read and the passes replay.
- **After:** relief when every charge is once and the chain verifies; a clean finding when not.
- **Peak and ending:** the peak is the post ledger showing every charge at one; the ending is the clean-run comparison matching. Remove the fear that reopening will cost money twice.

## Juice and feedback moments

- **Journal replays** (level 1): pass rows move from interrupted to replayed with their entry id; reduced motion: rows appear replayed; sound: none.
- **Exactly-once confirmed** (level 2): each charge settles at a count of one and the chain panel verifies; reduced motion: static values; sound: one quiet, low tone, opt-in.
- **Double post or lost pass - a finding** (level 3): the row is held amber with its amount and tick until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- Should a student ever be able to choose which passes to replay, or is recovery always automatic?
- How much of the journal should be visible before it becomes noise?
- Is a clean-run comparison the clearest determinism proof for a student?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A Night pass writes its journal entry before mutating committed state.
- [ ] No ledger entry, indemnity, wage or upkeep is posted twice on replay.
- [ ] An interrupted pass is applied exactly once, never skipped.
- [ ] State hashes, row hashes and the run manifest verify after recovery.
- [ ] A fresh run from the same seed reproduces the recovered state exactly.
- [ ] The recovery plan is shown before replay with the passes to apply and the charges already committed, and the receipt stays on the desk after.
- [ ] A pass without a journal entry is held visible as "cannot replay safely" and the run stays paused.
- [ ] Charge counts render "posted once"/"posted twice" in words, and a missing count is "unavailable", not zero.
- [ ] The chain panel names the first invalid link, not just the last seal.
- [ ] At 360 px there is no horizontal overflow, the comparison is keyboard complete, and a test asserts the wage is not posted twice.

## Core dependencies (out of scope)

- Atomic writes and the run store are persistence authority; the UI shows their outcome.
- Journal replay and exactly-once posting are engine authority; the UI reports counts and verdicts.
- Manifest and archive verification are persistence authority; the UI names the first broken link.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
