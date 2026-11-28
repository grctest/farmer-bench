# Stage 6 — Partial-probe (`--collect --base`)

Verdict: works; fails closed. Evidence: runtime-probed.

Probe file: `/tmp/opencode/base-sections.json` with `{"v4":{...6 booleans...},"v8":{"metrics":[{"id":"x","withinBand":true}]}}`. Command: `bun run scripts/validity-gates.ts -- --collect --base /tmp/opencode/base-sections.json --pretty`.

Result: exit 1; `evidence` keys `v4,v6,v7,v8,v9`; `missing ["V1","V2","V3","V5"]`; `report.publishable=false`; `performanceParity.pass=true`. The supplied sections are no longer silently dropped — the stale F2 defect is fixed by `normalizeEvidenceBase:333-407`, which maps v1–v9 into input fields and carries v10 as `extra`. Unknown keys throw `unsupported key in --base evidence`.

No external evidence can mask an absent gate: V1/V2/V3/V5 remain failing. Settlement: none — collection is read-only and prints JSON (or writes only to an explicit `--out` path).
