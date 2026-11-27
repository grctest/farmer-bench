# Stage 5 — Report write

`writeSeasonReport` records statistics and enforces seed non-disclosure. It does not record a gate decision, V1–V9 status, dominance evidence, or a publishable flag.

## Code

`src/farmbench/season/reports.ts#writeSeasonReport:292-299`:

```ts
export async function writeSeasonReport(path, report: SeasonReport): Promise<string> {
  assertPublicArtifactDisclosesNoSeed(report);  // :296
  await writeFileAtomic(path, JSON.stringify(report, null, 2));  // :297
  return path;
}
```

`SeasonReport` (`reports.ts:48-63`) fields: `schemaVersion`, `seasonId`, `generatedAt`, `leaderboard`, `allAttemptsLeaderboard`, `modelCosts`, `failures`, `noActionPolicy`, `totals`, `navAudits`. No validity field.

Live chain: `src/farmbench/season/cli.ts#runSeasonCli:225` builds the report, `:252-255` writes it, `:256-258` writes the leaderboard when non-null, and `:296` returns `report.leaderboard === null ? 1 : 0`. The comment at `:294-295` says "A valid but non-rankable season is still a failed publication: emit the evidence report and return nonzero so CI cannot mistake it for success" — but the only condition is rankability, and no evidence report is emitted.

## Probe result

Probe `P6` built a real report from the seed-1 365-day attempt and wrote it. Both the in-memory report keys and the written JSON keys were:
`["schemaVersion","seasonId","generatedAt","leaderboard","allAttemptsLeaderboard","modelCosts","failures","noActionPolicy","navAudits","totals"]`.
Probe field `P6_VALIDITY_FIELDS_IN_REPORT` was `[]` — there is no validity, gate, dominance, evidence or publish field anywhere in the artifact. The season still produced a leaderboard and exited 0 despite being unprofitable (`profitCents: -7676494`).

## Works

- `assertPublicArtifactDisclosesNoSeed` (`src/farmbench/runner/results.ts:646`, called at `reports.ts:296`) is a real, implemented safety check on public artifacts.
- Writes are atomic via `writeFileAtomic`.

## Broken / missing

- Writing a report is indistinguishable from publishing one: there is no gate decision in the file and no call to the gate evaluator anywhere on this path (`P6`, caller chain above).
- A leaderboard is written to the data dir immediately after the report (`season/cli.ts:256-258`) without any validity precondition.

## Fix

Extend `SeasonReport` with `release: ValidityReleaseReport` and `publishable: boolean` (plus `dominance` evidence). Make `writeSeasonReport` accept a `ValidityReleaseReport`, fail closed when `publishable === false`, and emit a sibling `release.json` containing the gate results. Gate the `writeLeaderboard` call in `season/cli.ts:256` on the same decision, and change the exit condition at `:296` to use `publishable` rather than only `leaderboard === null`.
