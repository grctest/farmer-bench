# Tool-name budget (200 names)

## Intent

`lat.md/providers.md#Agent observability`: `visibleToolNames` enforces
`MAX_PROMPT_TOOL_NAMES = 200`, "front-loading enabling tools named by
severity-ranked alerts, deadlines, notices and due herd care before expansion
levers and the generic tail". Native tool schemas carry the complete surface,
but a text-only caller can only act on names that appear in the prompt.

## Current implementation

- `MAX_PROMPT_TOOL_NAMES = 200` (`src/farmbench/providers/prompt.ts:217`).
- `visibleToolNames` (`prompt.ts:321-371`) builds the slice in this order:
  1. `availableTools(session)` is the admission authority
     (`prompt.ts:326-329`; `src/farmbench/runner/dispatcher.ts:1719-1726`),
     which itself filters the registry by phase and farm state
     (`src/farmbench/tools/registry.ts:1054-1088`).
  2. Enabling tools from severity-ranked alerts, then deadlines, then notices,
     then `manage_livestock` for due herd care (`prompt.ts:338-352`).
  3. Expansion tools plus information-domain tools, then profit-lever tools
     (`prompt.ts:356-366`).
  4. The generic tail, then `.slice(0, maxNames)` (`prompt.ts:367-370`).
- The slice is computed from `observationForPrompt` (the de-duplicated but
  un-trimmed alert list), even when `render` is re-rendering a trimmed view:
  `prompt.ts:644-648`. That means an alert dropped from the prompt body by the
  25-alert cap can still keep its enabling tool in the text slice. This is a
  deliberate-looking reachability property, and it is what the probe observed.

## Runtime probe (seed 1)

- `availableTools(createSession(run))` = 511 names in the morning phase (the
  registry has 517 tools, 524 provider-visible with aliases; phase/state
  admission narrows the day surface).
- `buildDayPrompt` emitted exactly 200 names; the names line is 3,796 chars.
- With 60 synthetic high-severity alerts each naming a distinct tail tool, all
  61 unique high-alert enabling tools were present in the 200-name slice, even
  after 36 high alerts were dropped from the observation body. The alert-first
  ordering is what keeps them in.
- With the 4,000-char floor, the names line itself can be cut (see
  `03-notice-cap-and-character-floor.md`).

## Assessment

- 200-name cap enforced: **holds** (runtime: exactly 200).
- Enabling tools lead the slice: **holds** (source + runtime).
- Enabling tool of a critical alert stays inside the cap under a flood of
  alerts: **holds** while the number of distinct alert-named tools is below
  200. Above 200 distinct enabling tools the slice necessarily cuts the
  lowest-priority ones; alerts are ordered first, so the cut falls on notices
  and the generic tail, not on critical alerts.
- Only admitted tools are listed: **holds** (`availableSet.has(name)`).
