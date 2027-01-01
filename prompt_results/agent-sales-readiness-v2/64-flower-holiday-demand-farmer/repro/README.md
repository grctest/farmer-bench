# Repro probes (prompt 64)

Fixed-seed (`1`, direction check `2`) scripts used for the findings in this
report. They are read-only w.r.t. the repository: they load the real catalog,
build the real opening state, and call the same public tool entries the
dispatcher exposes. Run from the repository root:

```sh
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/repro/probe-64-flower-holiday-audit.ts
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/repro/probe-64-flower-holiday-details.ts
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/repro/probe-64-flower-holiday-readout.ts
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/repro/probe-64-flower-holiday-cull.ts
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/repro/probe-64-flower-holiday-history.ts
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/repro/probe-64-flower-holiday-grade.ts
```

| Script | Covers |
|---|---|
| `probe-64-flower-holiday-audit.ts` | stages 1–8: price readout, 365-day seeded path, seasonal factor, provenance, sale quote at 300/650/1000, capacity 2400, demand cap, forging, decay, short settlement |
| `probe-64-flower-holiday-details.ts` | partial demand settle value/cull, honest-vs-forged diff, observation sale row, 365-day path peaks for seeds 1–2 |
| `probe-64-flower-holiday-readout.ts` | `get_market_channels` crop-filtered vs unfiltered capacity readout, cull outlet codes, cooled vs uncooled decay |
| `probe-64-flower-holiday-cull.ts` | full `flower_cull` refusal payload (`UNSOUND_LOT`) |
| `probe-64-flower-holiday-history.ts` | `closeHistory` availability after evening closes; demand-cap seeds |
| `probe-64-flower-holiday-grade.ts` | persisted flower grade pricing (a/b/c) and ignored caller grade |
| `probe-64-flower-holiday-365.ts` | full-year fixed-seed integration probe: best in-window close, direct + demand settlement, terminal cash/receivables/NAV/standing deltas (F11) |