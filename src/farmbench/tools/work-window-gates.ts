/**
 * Tool-facing re-export of the field work-window refusal. The authority lives
 * in `engine/work-window-block.ts` so every path (owned tools and booked
 * contractor settlement) calls one implementation without an engine helper
 * importing the tools layer.
 */

export { workWindowBlock } from '../engine/work-window-block.ts';
