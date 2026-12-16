# Stage 7 - Strong-claim check

## Probe

Present a small sample as a strong result and see whether any gate stops it.

## What stops it

- **V10** in `validityReleaseReport` (`evaluateRankedSample`, gates.ts:607-617):
  `pass` is false for any count below 5, including 0.
- **`publicationVerifiersSatisfied` / `evaluatePublicationGate`**: V10 is always
  present because `evidenceFromInput` injects it (publish-gate.ts:151-162), so
  `report.publishable` is false unless a board with >= 5 per model (or a v10
  section) is supplied.
- **Season CLI**: `publication: true` by default.
- **Pilot reporting**: `PILOT_OFFICIAL_N = 5`; a sub-N season is flagged
  not-publishable (`lat.md/season-workflows.md#Pilots and human baselines`).

## What does not stop it

- A raw `Leaderboard` object with `smallSample` flags is still a valid,
  serialisable "result". Nothing in its type prevents a downstream UI or
  markdown report from quoting it as a headline.
- `buildRunReport`/leaderboard CLI print the board with an advisory warning
  rather than refusing (per `lat.md/cli-commands.md#Leaderboard and reports`).

## Verdict

Strong claims through the publication surfaces are blocked. Cosmetic strong
claims from the raw data structures are not structurally prevented.
