/**
 * Probe 2 — seed 1: force the archive past MEMORY_ARCHIVE_ENTRY_LIMIT and check
 * that the oldest values drop, archiveOverflowCount reports the loss, paging
 * has no gaps, and whether the overflow is readable through the dispatcher.
 * Run: bun prompt_results/agent-extra-readiness/information/agent-memory-archival-recall-farmer/probes/probe-02-archive-overflow.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  applyMemoryPatch,
  emptyMemory,
  MEMORY_ARCHIVE_ENTRY_LIMIT,
  paginateMemoryArchive,
} from '../../../../../src/farmbench/engine/memory.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const stamp = { yearIndex: run.state.clock.yearIndex, day: run.state.clock.day };

let memory = run.state.memory ?? emptyMemory();
const totalWrites = MEMORY_ARCHIVE_ENTRY_LIMIT + 5;
for (let index = 0; index < totalWrites; index += 1) {
  memory = applyMemoryPatch(
    memory,
    { section: 'plans', value: `plan-${index}` },
    stamp,
  );
}
const archive = memory?.archive ?? [];
const overflowCount = memory?.archiveOverflowCount;

const firstPage = paginateMemoryArchive(memory, 0, 25);
const lastCursor = Math.floor((archive.length - 1) / 25) * 25;
const lastPage = paginateMemoryArchive(memory, lastCursor, 25);

const session = createSession({ ...run, state: { ...run.state, memory } });
const dispatcherArchive = await invokeTool(session, 'get_memory', {
  archive: true,
  cursor: 0,
  limit: 25,
});
const defaultRead = await invokeTool(session, 'get_memory', {});

const getMemoryTool = findTool('get_memory');
const directArchivePage = getMemoryTool?.invoke(session.run.state, {
  archive: true,
  cursor: 0,
  limit: 25,
});

const out = {
  seed: '1',
  limit: MEMORY_ARCHIVE_ENTRY_LIMIT,
  totalWrites,
  archiveLength: archive.length,
  overflowCount,
  oldestRetained: archive.at(0)?.value,
  newestRetained: archive.at(-1)?.value,
  droppedBeforeFirst: totalWrites - archive.length,
  firstPage: {
    itemCount: firstPage.items.length,
    nextCursor: firstPage.nextCursor,
    overflowCount: firstPage.overflowCount,
    first: firstPage.items.at(0)?.value,
    last: firstPage.items.at(-1)?.value,
  },
  lastPage: {
    itemCount: lastPage.items.length,
    nextCursor: lastPage.nextCursor,
    first: lastPage.items.at(0)?.value,
    last: lastPage.items.at(-1)?.value,
  },
  dispatcherArchiveRead: {
    code: dispatcherArchive.code,
    data: dispatcherArchive.data,
  },
  dispatcherDefaultRead: {
    code: defaultRead.code,
    archiveLength: (defaultRead.data as any)?.archive?.length,
    includesWholeArchive:
      ((defaultRead.data as any)?.archive?.length ?? 0) === archive.length,
  },
  handlerArchivePage: {
    code: directArchivePage?.code,
    itemCount: (directArchivePage?.data as any)?.items?.length,
    overflowCount: (directArchivePage?.data as any)?.overflowCount,
    nextCursor: (directArchivePage?.data as any)?.nextCursor,
  },
};
console.log(JSON.stringify(out, null, 2));
