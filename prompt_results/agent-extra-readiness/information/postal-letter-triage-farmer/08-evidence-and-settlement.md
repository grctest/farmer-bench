# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence of real dispatch?

## What works

- Deterministic inputs exist: `receiveLetters` draws on the `mail.arrival` stream addressed by seed/year/day/index (`src/farmbench/engine/letters.ts:216-249`), and the generated RFV uses the same seed (`forage.ts:565`). `observabilityReportKey`/`reportKey` grouping (`src/farmbench/runner/observability.ts:194,275`) would let a fixed-seed run group results by fidelity. **[source-verified]**
- A routed letter is observable post-hoc: `routedTo`, `dispatched`, `late`, `matchesRequired` are published in the `manage_mail` `route` envelope (`src/farmbench/tools/registry/letters.ts:171-183`) and persisted on the `LetterRecord` (`letters.ts:109-112`). **[source-verified]**

## What is broken / missing

- No shipped deterministic driver calls `manage_mail`: the default noop `run` advances through the dispatcher without agent tool calls, and `scripted_farm_year` drives crop/layer tools (`README.md:5`, `lat.md/cli-and-operations.md#Command surface`). With no live model provider authorized, a `--seed 1` year cannot exercise letter triage at all in this environment. **[source-verified]**
- Even if it were exercised, `dispatched: true` is not evidence of mutation for two templates (04-routing.md), and the published lab RFV is not the tested RFV (05-lab-report.md). **[source-verified]**
- `bun` is unavailable in this shell, so no runtime probe was run; no `--seed 1` dispatcher observation is claimed. **[environment-verified]**

## Fix

Add a provider-free scripted scenario (`--driver scripted_mail_triage --seed 1`) that calls `receive/open/route` for each template and asserts (a) non-zero cash delta for the two real dispatches, (b) `UNSUPPORTED_LETTER_ACTION` for the two unimplemented ones, and (c) the letter's RFV equals the settled forage-test RFV after the test resolves.
