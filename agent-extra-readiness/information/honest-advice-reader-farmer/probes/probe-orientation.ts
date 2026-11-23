/** Fixed-seed --seed 1 orientation/catalog/helper probe through the public dispatcher. */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { TOOL_REGISTRY } from '../../../../src/farmbench/tools/registry.ts';
import {
  fallbackArgKeysFor,
} from '../../../../src/farmbench/tools/input-schema-fallbacks.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);

function hasKeyDeep(value: unknown, key: string): boolean {
  if (value === null || typeof value !== 'object') return false;
  if (Array.isArray(value)) return value.some((v) => hasKeyDeep(v, key));
  const record = value as Record<string, unknown>;
  if (Object.prototype.hasOwnProperty.call(record, key)) return true;
  return Object.values(record).some((v) => hasKeyDeep(v, key));
}

const observation = await invokeTool(session, 'get_observation', {});
const obsData = observation.ok
  ? (observation.data as Record<string, unknown>)
  : {};
const networkBefore = await invokeTool(session, 'get_info_network', {});
const networkData = networkBefore.ok
  ? (networkBefore.data as Record<string, unknown>)
  : {};
const catalogue = (networkData['catalogue'] as Record<string, unknown>) ?? {};
const adviceCatalog = (catalogue['adviceSources'] as unknown[]) ?? [];
const freeAdvice = await invokeTool(session, 'get_advice', {});
const freeData = freeAdvice.ok
  ? (freeAdvice.data as Record<string, unknown>)
  : {};
const publishedSources = (freeData['sources'] as Array<Record<string, unknown>>) ?? [];

const eventBefore = await invokeTool(session, 'attend_event', {
  eventId: 'grain_rescue_training',
});
const networkAfter = await invokeTool(session, 'get_info_network', {});
const networkAfterData = networkAfter.ok
  ? (networkAfter.data as Record<string, unknown>)
  : {};

const registryNames = TOOL_REGISTRY.map((t) => t.name);
const adviceSchemaKeys = fallbackArgKeysFor('get_advice');
const eventSchemaKeys = fallbackArgKeysFor('attend_event');

console.log(
  JSON.stringify(
    {
      seed: '1',
      orientation: {
        observationOk: observation.ok,
        observationTopKeys: Object.keys(obsData).sort(),
        observationMentionsGetAdvice: hasKeyDeep(obsData, 'get_advice'),
        observationMentionsAdviceSources: hasKeyDeep(obsData, 'adviceSources'),
        rumourCount: Array.isArray(obsData['rumours'])
          ? (obsData['rumours'] as unknown[]).length
          : 0,
        sampleRumour: Array.isArray(obsData['rumours'])
          ? (obsData['rumours'] as unknown[])[0]
          : null,
      },
      toolExposure: {
        registryHasGetAdvice: registryNames.includes('get_advice'),
        registryHasGetInfoNetwork: registryNames.includes('get_info_network'),
        registryHasAttendEvent: registryNames.includes('attend_event'),
        getAdviceSchemaHasSource: adviceSchemaKeys.includes('source'),
        getAdviceSchemaHasTopic: adviceSchemaKeys.includes('topic'),
        getAdviceSchemaHasSourceId: adviceSchemaKeys.includes('sourceId'),
        attendEventSchemaHasEventId: eventSchemaKeys.includes('eventId'),
      },
      sourceCatalog: {
        cataloguedSources: adviceCatalog.length,
        publishedSources: publishedSources.length,
        catalogHasTruthKey: hasKeyDeep(adviceCatalog, 'truth'),
        publishedHasTruthKey: hasKeyDeep(publishedSources, 'truth'),
        firstCatalogEntry: adviceCatalog[0] ?? null,
        firstPublishedEntry: publishedSources[0] ?? null,
      },
      knowledgeFlags: {
        attendEventOk: eventBefore.ok,
        attendEventCode: eventBefore.ok ? 'OK' : eventBefore.code,
        before: (networkData['knowledgeFlags'] as unknown[]) ?? [],
        after: (networkAfterData['knowledgeFlags'] as unknown[]) ?? [],
      },
    },
    null,
    2,
  ),
);
