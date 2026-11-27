# Stage 8 — Evidence and settlement

Persona step: decide whether a fixed-seed year produces observable evidence that truncation and sorting stay honest.

## Runtime probe (label: runtime-probed)

Node 26 `--experimental-strip-types` with a `globalThis.Bun` catalog-I/O shim and `bun:sqlite` loader alias; no Bun binary, provider or persistence calls. Seed `1`.

- Baseline `get_observation`: `noticeCount:0`, `notices:[]`.
- After three `end_phase` calls: `noticeCount:6`, visible `6`.
- Synthetic burst A — 150 notices with code `MACHINE_BREAKDOWN` (tool `repair_machine`) injected into a state clone and passed to `buildObservation` (not through the dispatcher): `{total:150, count:150, visible:100, dropped:50, actionableVisible:150, withTool:100, firstWithTool:'NOTICE-A-050', lastWithTool:'NOTICE-A-149', sorted:true}`.
- Synthetic burst B — 130 notices mixing `MACHINE_GROUNDED` (unmapped) and `GENERIC_INFO` (passive): `{total:136, count:136, visible:100, dropped:36, actionable:5}`; the 5 actionable entries were natural chain-window notices with `get_lifecycle_duties`, confirming `MACHINE_GROUNDED` carries no tool.

Source-verified: cap constant 100 (`observe-views.ts:17`), slicing (`observe-views.ts:2964-2989`), `noticeCount` total (`observe.ts:2449`), id-sort via `compareCodeUnits` (`observe-alerts.ts:2358`), `uniqueNoticeId` suffixing (`core/ids.ts:134-143,182-187`).

## Settlement assessment

Truncation and counting are **honest**: the reported count is the total, the gap is disclosed, and the visible list is deterministic and id-sorted with actionable notices prioritised. The mechanic is **not fully safe for an agent**: an actionable burst can drop 50 enabling-tool notices, and a critical grounding notice has no enabling tool at all. These are targeted map/severity fixes, not a broken cap.

## Fix priorities

1. `observe-alerts.ts#NOTICE_TOOL_BY_CODE` — add `MACHINE_GROUNDED: 'repair_machine'`.
2. Add severity-aware ordering of actionable notices before `slice(-100)` in `observe-views.ts:2983`.
3. Zero-pad `uniqueNoticeId` suffixes (`core/ids.ts:134-143`).
4. Add `visibleActionableNotices` or rename `actionableNotices` to make the count/visible distinction explicit.
