# Stage 7 - Profitability-floor probe

## Is there a minimum-profit rejection?

**No (source-verified).** `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1`
(check-reference-year.ts:26) is used only to test the `profitable` flag:

- `profitable && profit < 1` → problem.
- `!profitable && profit >= 1` → problem.

There is no branch that rejects an attempt for `profitCents < 0`. The current
committed reference is itself deeply unprofitable (-23M/-27M/-16M cents per
`lat.md/validity-evidence.md#Baselines`), so a floor would have failed long ago.
The floor is a flag-honesty check, exactly as documented.

## Is publication a script and not a public tool?

**Yes.** The public tool surface (`farmbench publish`) consumes validity
evidence; it has no reference-year command. Reference drift is enforced by
`reference:check` in `RELEASE_COMMANDS` (`scripts/release.ts:183`) and by
`bun run reference:check` locally. `scripts/validity-gates.ts` never invokes
`check-reference-year`.

## Consequence

An agent or operator using only `farmbench publish` cannot know whether the
reference year drifted. Only the release wrapper checks it.
