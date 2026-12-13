# Verification

## Method

- Source-only audit of `/workspace/farmer-bench` at the current checkout. No game run, no
  dispatcher probe, no live model provider, no test suite and no full check chain.
- Design intent read from `lat.md/livestock.md`, `lat.md/livestock-systems.md`,
  `lat.md/crops.md`, `lat.md/enterprise-economics.md` and `README.md`.
- Every finding is traced to a file and symbol. Runtime behavior is **not re-probed**.

## Checks performed

| Check | Result |
|---|---|
| Light hours set through a real tool | Yes: `manage_poultry action=light` |
| Light value persisted | Yes: `photoperiodHours` on batches |
| Light hours bounded | Yes: 8-18 |
| Light costs cash | No (LPE-01) |
| Lay multiplier reads persisted light | Yes |
| Lay multiplier reads molt | No; caller applies 0.15 (LPE-05) |
| Status multiplier includes age | No (LPE-02) |
| Flock view aggregates all batches | No (LPE-03) |
| Natural day length wired | No (LPE-04) |
| `advanceLayerProgramNight` posts egg lots | No; `collect_eggs` does |
| Egg lot once per day | Yes: last-collect guard + lot-id guard |
| Shell quality from feed/health | No (LPE-06) |
| Egg lot reaches inventory/NAV | Yes: minted lot valued in `computeNav` |
| Paired maintained-vs-short lens | No (LPE-07) |

## Not verified

- Exact egg dozens and revenue delta between 12 h and 14 h arms.
- Whether molt pays at current egg prices over a 45-day recovery.
- Any end-to-end claim about `manage_poultry` or `collect_eggs` in a live season.
