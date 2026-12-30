/**
 * Probe 1 — seed 1: overwrite legacy and structured memory, confirm archive
 * entries carry reason + clock stamp, confirm filtered archive paging, and
 * confirm structured/legacy patch forms stay disjoint (no archive churn on an
 * identical rewrite).
 * Run: bun prompt_results/agent-extra-readiness/information/agent-memory-archival-recall-farmer/probes/probe-01-archive-recall-and-patch.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const session = createSession(run);
const state = () => session.run.state as any;
const archiveOf = () => (state().memory?.archive ?? []) as any[];

const clockAtStart = { ...state().clock };

const legacy1 = await invokeTool(session, 'update_memory', {
  section: 'plans',
  value: 'plan A',
});
const legacy2 = await invokeTool(session, 'update_memory', {
  section: 'plans',
  value: 'plan B',
});
const legacyArchiveAfterOverwrite = archiveOf().slice();

const legacyIdentical = await invokeTool(session, 'update_memory', {
  section: 'plans',
  value: 'plan B',
});
const archiveAfterIdentical = archiveOf().length;

const structured1 = await invokeTool(session, 'update_memory', {
  patch: { plans: { p1: { text: 'alpha' } } },
});
const structured2 = await invokeTool(session, 'update_memory', {
  patch: { plans: { p1: { text: 'beta' } } },
});
const structuredIdentical = await invokeTool(session, 'update_memory', {
  patch: { plans: { p1: { text: 'beta' } } },
});
const afterStructured = archiveOf().slice();

const deleted = await invokeTool(session, 'update_memory', {
  patch: { plans: { p1: null } },
});
const afterDelete = archiveOf().slice();

const mixedStructuredLegacy = await invokeTool(session, 'update_memory', {
  patch: { plans: { p2: { text: 'gamma' } } },
  section: 'plans',
  value: 'mixed',
});
const mixedLegacyDelete = await invokeTool(session, 'update_memory', {
  section: 'plans',
  value: 'x',
  deleteSection: 'notes',
});
const mixedScratchpad = await invokeTool(session, 'update_memory', {
  scratchpad: 's',
  section: 'plans',
  value: 'x',
});
const confirmWithoutStructured = await invokeTool(session, 'update_memory', {
  section: 'plans',
  value: 'x',
  confirm_delete: true,
});
const deleteSectionOnly = await invokeTool(session, 'update_memory', {
  deleteSection: 'notes',
});
const scratchpadOnly = await invokeTool(session, 'update_memory', {
  scratchpad: 'scratch text',
});
const confirmStructuredDelete = await invokeTool(session, 'update_memory', {
  patch: { notes: { n1: { text: 'one' } } },
  confirm_delete: true,
});

const archiveAll = await invokeTool(session, 'get_memory', {
  archive: true,
  cursor: 0,
  limit: 25,
});
const archivePlans = await invokeTool(session, 'get_memory', {
  archive: true,
  section: 'plans',
  cursor: 0,
  limit: 25,
});
const archiveByEntryId = await invokeTool(session, 'get_memory', {
  archive: true,
  section: 'plans',
  entry_id: 'p1',
  cursor: 0,
  limit: 25,
});
const sectionPage = await invokeTool(session, 'get_memory', {
  section: 'plans',
  cursor: 0,
  limit: 25,
});
const recallQuery = await invokeTool(session, 'get_memory', {
  action: 'recall',
  refs: ['F-001'],
});
const readDefault = await invokeTool(session, 'get_memory', {});
const readLargeLimit = await invokeTool(session, 'get_memory', {
  cursor: 0,
  limit: 50,
});

const updateMemoryTool = findTool('update_memory');
const getMemoryTool = findTool('get_memory');
const directArchive = getMemoryTool?.invoke(state(), {
  archive: true,
  cursor: 0,
  limit: 25,
});
const directDeleteSection = updateMemoryTool?.invoke(state(), {
  deleteSection: 'plans',
});
const directScratchpad = updateMemoryTool?.invoke(state(), {
  scratchpad: 'direct scratch',
});

const out = {
  seed: '1',
  clockAtStart,
  schemaExposure: {
    getMemoryProps: Object.keys(
      (getMemoryTool?.inputSchema?.properties ?? {}) as Record<
        string,
        unknown
      >,
    ).sort(),
    updateMemoryProps: Object.keys(
      (updateMemoryTool?.inputSchema?.properties ?? {}) as Record<
        string,
        unknown
      >,
    ).sort(),
  },
  dispatcherReachability: {
    getMemoryArchive: {
      code: archiveAll.code,
      data: archiveAll.data,
    },
    getMemoryArchiveSection: {
      code: archivePlans.code,
      data: archivePlans.data,
    },
    getMemoryArchiveEntryId: {
      code: archiveByEntryId.code,
      data: archiveByEntryId.data,
    },
    getMemorySection: { code: sectionPage.code, data: sectionPage.data },
    getMemoryRecall: { code: recallQuery.code, data: recallQuery.data },
    getMemoryLimit50: { code: readLargeLimit.code, data: readLargeLimit.data },
    updateMemoryDeleteSection: {
      code: mixedLegacyDelete.code,
      data: mixedLegacyDelete.data,
    },
    updateMemoryScratchpad: {
      code: mixedScratchpad.code,
      data: mixedScratchpad.data,
    },
    updateMemoryConfirmDelete: {
      code: confirmWithoutStructured.code,
      data: confirmWithoutStructured.data,
    },
    updateMemoryDeleteSectionOnly: {
      code: deleteSectionOnly.code,
      data: deleteSectionOnly.data,
    },
    updateMemoryScratchpadOnly: {
      code: scratchpadOnly.code,
      data: scratchpadOnly.data,
    },
    updateMemoryStructuredConfirmDelete: {
      code: confirmStructuredDelete.code,
      data: confirmStructuredDelete.data,
    },
  },
  handlerDirect: {
    getMemoryArchive: directArchive?.code,
    getMemoryArchiveItemCount: (
      directArchive?.data as { items?: unknown[] } | undefined
    )?.items?.length,
    updateMemoryDeleteSection: directDeleteSection?.code,
    updateMemoryScratchpad: directScratchpad?.code,
  },
  archiveStamps: legacyArchiveAfterOverwrite.map((e: any) => e.archivedAt),
  legacyOverwrite: {
    code: legacy2.code,
    archiveEntry: legacyArchiveAfterOverwrite.at(-1),
    archiveLength: legacyArchiveAfterOverwrite.length,
  },
  legacyIdenticalRewrite: {
    code: legacyIdentical.code,
    archiveLength: archiveAfterIdentical,
    churned: archiveAfterIdentical !== legacyArchiveAfterOverwrite.length,
  },
  structuredOverwrite: {
    code: structured2.code,
    archiveEntry: afterStructured.at(-1),
    archiveLengthAfterStructured: afterStructured.length,
  },
  structuredIdenticalRewrite: {
    code: structuredIdentical.code,
    churned:
      afterStructured.length !==
      legacyArchiveAfterOverwrite.length + 1,
  },
  structuredDelete: {
    code: deleted.code,
    archiveEntry: afterDelete.at(-1),
  },
  patchDiscipline: {
    mixedStructuredLegacy: {
      code: mixedStructuredLegacy.code,
      data: mixedStructuredLegacy.data,
    },
    mixedLegacyDelete: {
      code: mixedLegacyDelete.code,
      data: mixedLegacyDelete.data,
    },
    mixedScratchpad: {
      code: mixedScratchpad.code,
      data: mixedScratchpad.data,
    },
    confirmWithoutStructured: {
      code: confirmWithoutStructured.code,
      data: confirmWithoutStructured.data,
    },
  },
  archivePages: {
    all: {
      itemCount: (directArchive?.data as any)?.items?.length,
      reasons: ((directArchive?.data as any)?.items ?? []).map(
        (i: any) => i.reason,
      ),
    },
  },
  defaultRead: {
    code: readDefault.code,
    hasArchive: Array.isArray((readDefault.data as any)?.archive),
    archiveLength: (readDefault.data as any)?.archive?.length,
    sections: (readDefault.data as any)?.sections,
  },
};
console.log(JSON.stringify(out, null, 2));
