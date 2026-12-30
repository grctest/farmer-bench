# Stage 5 — Round trip

**Question:** at `--seed 1`, do baseline and `renamed` produce identical state
transitions?

## What the contract says

`lat.md/providers.md#Fidelity and perturbation`: "Observability and perturbation
change what the model sees, never canonical state." A lossless round trip means
the same agent actions under a renamed tool surface produce the same canonical
mutations, reads and settlement as the baseline profile.

## What was probed

`probes/probe-01-roundtrip-provider-day.seed1.ts`:

- seed `1`, fresh `createRun` and `createSession` per profile;
- the same five actions at the same times:
  `order_input`, `start_work_order`, `get_field_status`, `get_work_orders`,
  `get_observation`;
- `runProviderDay` with `baseline` (canonical call names) and `renamed`
  (`*_v2` call names emitted by the scripted adapter);
- one simulated day through all three interactive phases
  (`morning`, `afternoon`, `evening`).

## Results

| Measure | baseline | renamed | Equal |
|---|---|---|---|
| boot state hash | `05f4e207cc50c37c…` | `05f4e207cc50c37c…` | yes |
| final state hash | `289a9b45862a7895…` | `289a9b45862a7895…` | yes |
| NAV (cents) | `22,051,821` | `22,051,821` | yes |
| cash (cents) | `9,859,266` | `9,859,266` | yes |
| work-order count | `1` | `1` | yes |
| work-order hash | `c6e8a8c09bcb3130…` | `c6e8a8c09bcb3130…` | yes |
| `get_field_status` data hash | `2df9813fd19379fa…` | `2df9813fd19379fa…` | yes |
| `get_work_orders` data hash | `c6e8a8c09bcb3130…` | `c6e8a8c09bcb3130…` | yes |
| `get_observation` data hash | `381c0e459180c5fb…` | `381c0e459180c5fb…` | yes |
| `_v2` anywhere in state | no | no | — |
| renamed alias in state | — | no | — |

Comparison block from the probe:

```json
"comparison": {
  "stateHashEqual": true,
  "navEqual": true,
  "cashEqual": true,
  "workOrdersEqual": true,
  "observationEqual": true,
  "transcriptCallsEqual": true,
  "renamedAliasLeakedIntoState": false
}
```

The transcript records the same canonical calls in both profiles; the raw
emissions differ only by the `_v2` suffix
(`emittedCalls` in `probes/probe-01-roundtrip-provider-day.seed1.out`).

## What is broken or missing

1. **Translation evidence is dropped (M1).** `toolCallTranslations` is `[]` on
   both profiles because the success transcript entry omits it, even though the
   renamed adapter emitted `*_v2` names. See stage 3/4.
2. **The round trip cannot be validated with the public `run` CLI (H2).** Its
   deterministic drivers do not build prompts or translate calls, and
   `scripted_farm_year` ignores `--perturbation`. The probe above uses the
   provider-day API directly, which is not the same as the CLI workflow named in
   the prompt.
3. **The prompt surface is not a clean rename (H3).** The canonical core-tool
   cheat-sheet and canonical alert `enablingTool` values remain visible under
   `renamed`, and the truncation marker is corrupted. The state result is
   right, but the "renamed" interface is not uniformly renamed.

## Year-scale evidence and its limits

A full 365-day live dispatcher year was not re-run: one simulated day in this
environment costs roughly 10–20 seconds, so a year is impractical. The
committed reference artifact `docs/reference/scripted-year-baseline.json`
records a baseline-only seed-1 run (`finalHash 362bcd64b3167235…`,
`terminalNavCents 12,064,668`, `harvestedCropLots 0`). It has no perturbed
counterpart, so it cannot establish parity; it only confirms the baseline
reference exists and is reproducible. See
[verification.md](verification.md) for the full limitation record.

## Verdict for this stage

**Pass on the observed canonical state round trip at seed 1** (table above);
**qualified by H1/H2/H3/M1** (verifier wiring, CLI reachability, prompt
consistency and evidence retention).
