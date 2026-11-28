# Stage 5 — Evidence

Verdict: partial. Evidence: source-verified + runtime-probed.

Probe metadata from `--self-check --pretty`: `platform=linux-x64`, `cpuModel=AMD Ryzen 7 5800X 8-Core Processor`, `nodeVersion=v26.3.0`, `warmupSamples=2`, `timedSamples=8`; seven labels with p95s `scoring_full 1, grid_night_close 1 (parity true), phase_commit 2, archive_write 2, archive_verify 1, manifest_write 2, provider_day 78`. `PerformanceSample` includes p50/p95/max, min/stdev, CPU user/system ms and heap delta/peak (`performance.ts:208-223`), and stores are closed/removed in `finally` (`:507-510`).

Missing: no `--profile --out` writes a canonical-hashed artifact (R17-F3), no before/after p95 block paired with a ruleset hash proof (R17-F2), and no `skippedLabels` list (R17-F5). The profile is embedded in script JSON only; `src/farmbench/public/ops-validity.ts` exports no performance helper.
