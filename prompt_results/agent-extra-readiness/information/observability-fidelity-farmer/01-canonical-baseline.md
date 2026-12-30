# 01 — Canonical baseline

## Scope

Capture canonical state for a fixed `--seed 1` before any fidelity
transformation is applied.

## What was observed

`probes/probe-01-baseline-and-prompt.seed1.ts` (`probe-01-baseline-and-prompt.seed1.out`):

| Value | Seed 1 |
|---|---|
| `createRun({seed:'1'})` state hash | `779448e90f04d10decbd77c376e4690f19b99fd2740c07cf261ab5923f7b1517` |
| `snapshot(run).navCents` (holding) | `22137700` |
| `scoreFarmRun(...).opening.holding` | `22178500` |
| Fields / herds / alerts / deadlines | 1 / 1 / 18 / 7 |
| Tick | 0 (day 1, morning) |

`buildObservation(run.state, {seed: run.seed})` reads the state only. Its JSON is
byte-identical before and after applying all four fidelity levels
(`rawObservationUnchanged: true` in probe-01), and `applyObservability` returns
the exact input object for `full` (`fullReturnsSameObject: true`).

One platform detail matters for hash comparisons: `createSession` calls
`enableMarketRhythm` and stamps the state at session boot, moving the hash from
`779448e9…` to
`05f4e207cc50c37cb50d3d7670b796df3d6a253896de6602945275403f490c29`.
That boot hash is identical for `full`, `noisy`, `delayed` and `missing`
(`probe-02` and `probe-03`), so it is a session-boot change, not a
fidelity-derived one. Compare fidelity across the post-boot hash, not the raw
`createRun` hash.

The committed full-year seed-1 reference artifact
(`docs/reference/scripted-year-baseline.json`) records
`openingNavCents: 35110638`, `terminalNavCents: 12064668`,
`profitCents: -23045970`, `harvestedCropLots: 0`,
`finalHash: 362bcd64…`. It is produced by the full-fidelity scripted driver
with `allFields: true`, so its opening NAV differs from the single-field
probe opening; use it as the year-scale baseline anchor, not as a
same-state comparison.

## What works

- Canonical state is reachable and stable for seed 1.
- The observation builder and fidelity transform are pure over the baseline
  state in every runtime probe.
- The state hash after fidelity transforms is unchanged for all four levels.

## What is broken or missing

No fidelity defect was found at this stage. The session-boot market-rhythm
stamp is the only state transition seen while measuring the baseline, and it
is fidelity-independent.

## Fix / follow-up

- Record both the pre-session hash and the post-session boot hash in run
  diagnostics so operators comparing fidelity levels do not misattribute the
  market-rhythm stamp to fidelity.
- Keep `createRun` and `createSession` baseline artifacts separate when
  publishing seed parity evidence.

## Evidence / status

- Anchor: `src/farmbench/engine/facade.ts#createRun`,
  `src/farmbench/engine/facade.ts#snapshot`,
  `src/farmbench/runner/dispatcher.ts#createSession`,
  `src/farmbench/engine/observe.ts#buildObservation`.
- Probes: `probes/probe-01-baseline-and-prompt.seed1.out`,
  `probes/probe-02-tool-payloads.seed1.out`.
- **Status: PASS.**
