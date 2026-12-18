# Cell-kernel-close farmer — agent-readiness audit (re-run)

**Lens:** the live `closeDayCell` kernel closes `q_day` with product-of-quality sensitivities and a
zero-GDD thermal fallback — not the diagnostic helper. **Persona:** an AI agent driving seeded days
(`--seed 1`) through the public tool surface, reading `get_grid_status` / `get_field_status` between
`end_phase` calls, trying to run a profitable 365-day season.

**Verdict: READY-WITH-GAPS (kernel correct; agent observability and zoned settlement incomplete).**

The arithmetic of the live close is sound and source-verified: a real Night fourth kernel slice
feeds all six quality channels, `closeDayCell` writes `q_day = prod Q_c^s_c` with
`DEFAULT_SENSITIVITIES` summing to 1, the zero-GDD thermal fallback uses unweighted sums/counts,
accumulators and dirty bits are zeroed, and the closed raster reaches standing-crop NAV. Two gaps
keep it from being a clean pass: (1) the agent-facing `get_grid_status` tool reports **empty**
per-zone means and `fieldQDay: 1` on every non-Night tick, so the close is invisible during the
interactive phases when the agent actually looks; (2) the closed per-zone `q_day` never reaches
zoned crop development or zoned harvest settlement, so it cannot change harvested-lot value — the
dominant terminal-NAV outcome on realism fields, which always carry zones.

**Evidence policy for this re-run:** no runtime probes were executed. Per operator constraint, no
`bun test`, no `bun run farmbench smoke --seed 1`, and no frozen-March dispatcher probe were run;
every finding below is **source-verified** from the current checkout with an explicit live-caller
chain, or a **committed-artifact** (doc/test/e2e spec) read as a historical lead only.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `lastNightClosed`, checksum and geometry visible; closed per-zone means vanish on M/A/E ticks. |
| 2 | Tick accumulation | [02-tick-accumulation.md](02-tick-accumulation.md) | All 1,460 slices feed six channels + thermal fallback arrays (cadence fixed). |
| 3 | Night close | [03-night-close.md](03-night-close.md) | `closeNightChunks` writes `qDay` once per dirty cropped cell; no-sample cells skipped. |
| 4 | Sensitivity product | [04-sensitivity-product.md](04-sensitivity-product.md) | Geometric product with `DEFAULT_SENSITIVITIES` (sum 1), not an arithmetic blend. |
| 5 | Zero-GDD fallback | [05-zero-gdd-fallback.md](05-zero-gdd-fallback.md) | Unweighted thermal sum/count keeps `q_day` finite on no-heat days; persisted. |
| 6 | Clean-up | [06-clean-up.md](06-clean-up.md) | Per-cell accumulators/weights and dirty bits zeroed after close, including fallow. |
| 7 | Live versus diagnostic | [07-live-versus-diagnostic.md](07-live-versus-diagnostic.md) | Settlement reads the closed raster; `qDayForCell` (1/6 defaults) is dead. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Reaches standing-crop NAV; zoned harvest/settlement ignores it. |

Severity-ranked findings and exact file/symbol fixes: [findings-and-fixes.md](findings-and-fixes.md)
(2 High, 2 Medium, 4 Low), including a **Resolved since prior audit** section recording fixes that
landed after the previous report.

## Evidence labels

- **source-verified** — read in this checkout; live-caller chain given.
- **committed-artifact** — doc/test/e2e spec read as a historical lead, not re-executed.
- **not-re-probed** — runtime behavior (fixed-seed smoke or frozen-March probe) deliberately not re-run.
