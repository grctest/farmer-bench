# Verification

## Method

- Source-only audit of `/workspace/farmer-bench` at the current checkout. No game run, no
  dispatcher probe, no live model provider, no test suite and no full check chain.
- Design intent read from `lat.md/land-water.md`, `lat.md/environmental-systems.md`,
  `lat.md/community-welfare.md`, `lat.md/weather.md` and `README.md`.
- Every finding is traced to a file and symbol. Runtime behavior is **not re-probed**.

## Checks performed

| Check | Result |
|---|---|
| `yardRunoffRouting` derives risk from rain/containment | Yes in the helper; booleans are caller-supplied |
| The only Night caller supplies containment | No (YRD-01) |
| Routing can ever be true in a live run | No (YRD-01) |
| `runoffForField` used on the yard path | No (authority flag never true) |
| `waterwayConveyanceShare`/sediment live | Yes on the field path; not linked to yard mass (YRD-04) |
| Contamination risk consumed | No (YRD-03) |
| Complaint or fine from yard runoff | No (YRD-03) |
| Yard containment state/tool exists | No (YRD-02) |
| Yard readout exposes containment/ditch/rain | No |
| Paired contained-vs-uncontained lens | No (YRD-05) |

## Not verified

- Whether the seeded rain on a given day would route under a real containment state (no
  runtime probe).
- Exact standing or cash consequence of a runoff complaint.
- Any end-to-end claim about the drainage Night pass in a live season.
