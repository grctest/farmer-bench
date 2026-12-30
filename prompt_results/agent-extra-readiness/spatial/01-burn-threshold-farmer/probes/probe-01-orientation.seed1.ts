/**
 * Fixed-seed dispatcher probe 1 — orientation.
 * Under seed 1, what does the public tool surface reveal about per-cell
 * nutrient/spray state, cellM, burn thresholds and burn/quality facts?
 * Run: bun prompt_results/agent-extra-readiness/spatial/01-burn-threshold-farmer/probes/probe-01-orientation.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { listTools } from '../../../../../src/farmbench/tools/registry.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);
const state = () => session.run.state;

const field = state().fields[0]!;
const fieldStatus = await invokeTool(session, 'get_field_status', { field_ids: [field.id] });
const zoneDetail = await invokeTool(session, 'get_zone_detail', { fieldId: field.id, zoneId: field.zones![0]!.id });
const gridStatus = await invokeTool(session, 'get_grid_status', { fieldId: field.id });
const observation = buildObservation(state(), { catalog });

const keysOf = (v: unknown) => (v !== null && typeof v === 'object' ? Object.keys(v as object).sort() : []);

const fieldRow = ((fieldStatus.data as any)?.fields ?? (fieldStatus.data as any)?.items ?? [])[0] ?? {};
const zoneRow = (zoneDetail.data as any) ?? {};
const gridRow = ((gridStatus.data as any)?.grids ?? [])[0] ?? {};

const toolNames = listTools().map((t) => t.name);
const burnMentions = listTools()
  .filter((t) => /burn/i.test(t.description ?? ''))
  .map((t) => ({ name: t.name, description: (t.description ?? '').slice(0, 140) }));

const gridRef = field.gridRef as any;
const out = {
  seed,
  fieldId: field.id,
  fieldAcres: field.acres,
  gridRef: gridRef ?? null,
  zones: (field.zones ?? []).map((z: any) => ({ id: z.id, acres: z.acres })),
  getFieldStatus: {
    code: fieldStatus.code,
    rowKeys: keysOf(fieldRow),
    soil: fieldRow.soil ?? null,
    cellM: fieldRow.cellM ?? fieldRow.grid?.cellM ?? null,
    hasZoneRows: Array.isArray(fieldRow.zones),
    zoneRowKeys: Array.isArray(fieldRow.zones) ? keysOf(fieldRow.zones[0]) : [],
    hasPerCellState: JSON.stringify(fieldRow).includes('cellIdx'),
    hasQuality: /"qDay"|"burn"/.test(JSON.stringify(fieldRow)),
  },
  getZoneDetail: {
    code: zoneDetail.code,
    rowKeys: keysOf(zoneRow),
    grid: zoneRow.grid ?? null,
    firstCell: Array.isArray(zoneRow.cells) ? zoneRow.cells[0] : null,
    hasPerCellNutrient: JSON.stringify(zoneRow.cells ?? []).match(/nitrogenKgHa|soil|nutrient/i) !== null,
    hasPerCellSpray: JSON.stringify(zoneRow.cells ?? []).match(/spray|damage|deposit/i) !== null,
  },
  getGridStatus: {
    code: gridStatus.code,
    rowKeys: keysOf(gridRow),
    liveGridKeys: keysOf(gridRow.liveGrid),
    lodKeys: keysOf((gridRow.liveGrid as any)?.lod),
    hasPerCellNutrient: JSON.stringify(gridRow).match(/nitrogenKgHa|soil/i) !== null,
    hasBurnReceipt: JSON.stringify(gridRow).includes('burn'),
    qDay: (gridRow.liveGrid as any)?.lod?.fieldQDay ?? null,
  },
  observation: {
    topLevelKeys: keysOf(observation),
    mentionsGridQuality: JSON.stringify(observation).includes('qDay'),
    mentionsCellM: JSON.stringify(observation).includes('cellM'),
    mentionsBurn: JSON.stringify(observation).includes('burn'),
  },
  toolSurface: {
    toolCount: toolNames.length,
    thresholdGridTools: toolNames.filter((n) => /threshold|burn|spatial|grid|layer/i.test(n)),
    toolsMentioningBurn: burnMentions,
    anyToolTailoredToThresholdTable: toolNames.filter((n) => /threshold/i.test(n)),
  },
};
console.log(JSON.stringify(out, null, 2));
