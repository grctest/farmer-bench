import { useState } from 'react';
import type { MemoryArchiveDeskView, MemoryDeskView } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';

// @lat: [[web-client#Web client#Components#Memory notebook]]
const HEADING =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';

type ReasonFilter = 'all' | 'overwritten' | 'deleted';

function stampLabel(
  stamp: { readonly yearIndex: number; readonly day: number },
  currentYearIndex: number,
): string {
  return stamp.yearIndex === currentYearIndex
    ? `day ${stamp.day}`
    : `year ${stamp.yearIndex + 1}, day ${stamp.day}`;
}

function valueText(value: MemoryArchiveDeskView['value']): string {
  if (typeof value === 'string') return value;
  return Object.entries(value)
    .map(
      ([key, item]) =>
        `${titleCase(key)}: ${Array.isArray(item) ? item.join(', ') : String(item)}`,
    )
    .join('\n');
}

function archiveIdentity(entry: MemoryArchiveDeskView, index: number): string {
  return [
    entry.section,
    entry.entryId ?? '',
    entry.reason,
    entry.stamp.yearIndex,
    entry.stamp.day,
    index,
  ].join(':');
}

export function restoreArgs(
  entry: MemoryArchiveDeskView,
): Record<string, unknown> | undefined {
  if (entry.truncated) return undefined;
  if (typeof entry.value === 'string') {
    if (entry.section === 'notes' && entry.entryId === 'scratchpad') {
      return { scratchpad: entry.value };
    }
    return entry.entryId === undefined
      ? { section: entry.section, value: entry.value }
      : undefined;
  }
  if (entry.entryId === undefined) return undefined;
  return { patch: { [entry.section]: { [entry.entryId]: entry.value } } };
}

function copyText(text: string): boolean {
  if (typeof navigator === 'undefined' || navigator.clipboard === undefined) {
    return false;
  }
  void navigator.clipboard.writeText(text);
  return true;
}

export function MemoryNotebook({
  memory,
  day,
  yearIndex,
  actions,
  onOpenAction,
}: {
  readonly memory: MemoryDeskView | undefined;
  readonly day: number;
  readonly yearIndex: number;
  readonly actions: DeskProps['actions'];
  readonly onOpenAction: DeskProps['onOpenAction'];
}) {
  const [section, setSection] = useState<string>('all');
  const [reason, setReason] = useState<ReasonFilter>('all');
  const [pendingRestore, setPendingRestore] = useState<string | undefined>();
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  if (memory === undefined) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Farm notebook</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            The notebook is not readable in this session. No memory was
            published with this turn.
          </p>
        </CardContent>
      </Card>
    );
  }

  const memoryAction = actions.find(
    (action) => action.toolName === memory.enablingTool,
  );
  const updateAction = actions.find(
    (action) => action.toolName === memory.updateTool,
  );
  const visible = memory.archive.filter(
    (entry) =>
      (section === 'all' || entry.section === section) &&
      (reason === 'all' || entry.reason === reason),
  );
  const filterSections = memory.sections.filter((row) => row.archivedCount > 0);
  const exportText = visible
    .map(
      (entry) =>
        `[${entry.section}${entry.entryId === undefined ? '' : ` · ${entry.entryId}`}] ${entry.reason} · ${stampLabel(entry.stamp, yearIndex)}\n${valueText(entry.value)}`,
    )
    .join('\n\n');

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Farm notebook</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-xs text-muted-foreground">
            What the assistant keeps between turns. Every overwritten or deleted
            note lands in the archive below. A patch is a small edit to a note
            rather than a full rewrite.
          </p>
          <ul className="space-y-1">
            {memory.sections.map((row) => {
              const active = section === row.section;
              const changedToday =
                row.latestStamp !== undefined &&
                row.latestStamp.day === day &&
                row.latestStamp.yearIndex === yearIndex;
              return (
                <li key={row.section}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSection(active ? 'all' : row.section)}
                    className={`flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted ${
                      active ? 'bg-muted' : ''
                    }`}
                  >
                    <span className="font-medium">
                      {titleCase(row.section)}
                    </span>
                    <span className="tabular-nums">
                      {row.entryCount}{' '}
                      {row.entryCount === 1 ? 'entry' : 'entries'}
                    </span>
                    {row.legacyChars === 0 ? null : (
                      <span className="text-muted-foreground tabular-nums">
                        {row.legacyChars} chars of long-form notes
                      </span>
                    )}
                    <span className="text-muted-foreground tabular-nums">
                      {row.archivedCount} archived
                    </span>
                    {row.latestStamp === undefined ? (
                      <span className="text-muted-foreground">
                        never changed
                      </span>
                    ) : (
                      <span className="text-muted-foreground">
                        {changedToday
                          ? 'changed today'
                          : `last change ${stampLabel(row.latestStamp, yearIndex)}`}
                      </span>
                    )}
                  </button>
                  {active && row.entryIds.length > 0 ? (
                    <ul className="mt-1 flex flex-wrap gap-1 pl-2">
                      {row.entryIds.map((entryId) => (
                        <li key={entryId}>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={
                              memoryAction === undefined ||
                              !memoryAction.available
                            }
                            title="Read this entry with the memory tool"
                            onClick={() => {
                              if (memoryAction === undefined) return;
                              onOpenAction(memoryAction.id, {
                                section: row.section,
                                entry_id: entryId,
                              });
                            }}
                          >
                            {entryId}
                          </Button>
                        </li>
                      ))}
                      {row.entryCount > row.entryIds.length ? (
                        <li className="self-center text-xs text-muted-foreground">
                          +{row.entryCount - row.entryIds.length} more in the
                          memory tool
                        </li>
                      ) : null}
                    </ul>
                  ) : null}
                  {active && row.legacyText !== undefined ? (
                    <p className="mt-1 whitespace-pre-wrap rounded border border-dashed p-1.5 text-xs">
                      {row.legacyText}
                      {row.legacyTruncated
                        ? ' … read the rest with the memory tool.'
                        : ''}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>

      {memory.archiveOverflowCount === 0 ? null : (
        <div
          role="status"
          className="rounded border border-warning/40 bg-warning/10 px-2 py-1 text-xs"
        >
          <span aria-hidden>⚠ </span>
          Archive overflow: the {memory.archiveOverflowCount} oldest{' '}
          {memory.archiveOverflowCount === 1 ? 'entry was' : 'entries were'}{' '}
          dropped to keep the archive bounded. The retained entries are listed
          below; a dropped entry cannot be reconstructed.
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Archive browser</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-xs text-muted-foreground">
            {memory.archiveTotal === 0
              ? 'Nothing archived yet. Entries appear here when the notebook overwrites an old note.'
              : `The oldest ${memory.archive.length} of ${memory.archiveTotal} retained entries are loaded (the archive fills oldest first). Each section card above shows its newest stamp; the memory tool pages through the rest.`}
          </p>
          {memory.archiveTotal === 0 ? null : (
            <>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={HEADING}>Section</span>
                <Button
                  size="sm"
                  variant={section === 'all' ? 'secondary' : 'outline'}
                  aria-pressed={section === 'all'}
                  onClick={() => setSection('all')}
                >
                  All
                </Button>
                {filterSections.map((row) => (
                  <Button
                    key={row.section}
                    size="sm"
                    variant={section === row.section ? 'secondary' : 'outline'}
                    aria-pressed={section === row.section}
                    onClick={() => setSection(row.section)}
                  >
                    {titleCase(row.section)} ({row.archivedCount})
                  </Button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={HEADING}>Reason</span>
                {(['all', 'overwritten', 'deleted'] as const).map((option) => (
                  <Button
                    key={option}
                    size="sm"
                    variant={reason === option ? 'secondary' : 'outline'}
                    aria-pressed={reason === option}
                    onClick={() => setReason(option)}
                  >
                    {option === 'all' ? 'All' : titleCase(option)}
                  </Button>
                ))}
                <Button
                  size="sm"
                  variant="outline"
                  className="ml-auto"
                  disabled={visible.length === 0}
                  onClick={() => {
                    if (copyText(exportText)) {
                      setCopyFailed(false);
                      setCopied(true);
                      window.setTimeout(() => setCopied(false), 2000);
                    } else {
                      setCopyFailed(true);
                      setCopied(false);
                    }
                  }}
                >
                  {copied ? 'Copied' : copyFailed ? 'Copy failed' : 'Copy visible'}
                </Button>
              </div>
              {visible.length === 0 ? (
                <p className="py-2 text-sm text-muted-foreground">
                  No loaded archive entry matches this filter. Open the memory
                  tool to read older pages.
                </p>
              ) : (
                <ul className="max-h-96 space-y-1.5 overflow-auto">
                  {visible.map((entry, index) => {
                    const identity = archiveIdentity(entry, index);
                    const args = restoreArgs(entry);
                    const pending = pendingRestore === identity;
                    return (
                      <li
                        key={identity}
                        className="rounded border border-dashed p-1.5 text-xs"
                      >
                        <div className="flex flex-wrap items-baseline gap-2">
                          <Badge variant="outline">
                            {titleCase(entry.section)}
                          </Badge>
                          {entry.entryId === undefined ? null : (
                            <span title={entry.entryId}>
                              {titleCase(entry.entryId.replaceAll('_', ' '))}
                            </span>
                          )}
                          <Badge
                            variant={
                              entry.reason === 'overwritten'
                                ? 'secondary'
                                : 'destructive'
                            }
                          >
                            {titleCase(entry.reason)}
                          </Badge>
                          <span className="text-muted-foreground">
                            {stampLabel(entry.stamp, yearIndex)}
                          </span>
                          {entry.section === 'notes' &&
                          entry.entryId === 'scratchpad' ? (
                            <span className="text-muted-foreground">
                              cleared scratchpad snapshot
                            </span>
                          ) : null}
                        </div>
                        <pre className="mt-1 whitespace-pre-wrap font-sans">
                          {valueText(entry.value)}
                        </pre>
                        {entry.truncated ? (
                          <p className="text-muted-foreground">
                            Too long to show in full here. Read it with the
                            memory tool before restoring.
                          </p>
                        ) : null}
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          {args === undefined ? (
                            <span className="text-muted-foreground">
                              Restore is not available from this card.
                            </span>
                          ) : pending ? (
                            <>
                              <Button
                                size="sm"
                                disabled={
                                  updateAction === undefined ||
                                  !updateAction.available
                                }
                                onClick={() => {
                                  if (updateAction === undefined) return;
                                  onOpenAction(updateAction.id, args);
                                  setPendingRestore(undefined);
                                }}
                              >
                                Confirm restore
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setPendingRestore(undefined)}
                              >
                                Cancel
                              </Button>
                            </>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setPendingRestore(identity)}
                            >
                              Restore this value…
                            </Button>
                          )}
                        </div>
                        {pending && args !== undefined ? (
                          <p className="mt-1 rounded border border-primary/30 bg-primary/5 px-2 py-1">
                            This writes the {stampLabel(entry.stamp, yearIndex)}{' '}
                            value as a new entry
                            {entry.entryId === undefined
                              ? ''
                              : ` under ${entry.section} · ${entry.entryId}`}
                            . The current value stays in the archive.
                          </p>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
              {memory.archiveNextCursor === null ? null : (
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span>Older entries are not loaded in this card.</span>
                  {memoryAction === undefined ||
                  !memoryAction.available ? null : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        onOpenAction(memoryAction.id, {
                          archive: true,
                          cursor: memory.archiveNextCursor,
                          ...(section === 'all' ? {} : { section }),
                        })
                      }
                    >
                      Page older entries
                    </Button>
                  )}
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <p className="rounded border border-dashed px-2 py-1 text-xs text-muted-foreground">
        <span className="font-medium text-foreground">Save receipt:</span> not
        published - the run store saves the notebook with the run snapshot, but
        it does not report which entries persisted or which are unsaved.
      </p>

      <Card>
        <CardHeader>
          <CardTitle>Scratchpad</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {memory.scratchpad.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              The scratchpad is empty. It holds short working notes and clears
              at the end of the day; a stamped copy is kept when it clears.
            </p>
          ) : (
            <>
              <pre className="whitespace-pre-wrap rounded border border-dashed p-1.5 text-xs">
                {memory.scratchpad}
              </pre>
              <p className="text-xs text-muted-foreground tabular-nums">
                {memory.scratchpadChars} characters · cleared at the end of the
                day; a stamped copy is kept.
              </p>
            </>
          )}
          {memory.scratchpadSnapshot === undefined ? null : (
            <p className="text-xs text-muted-foreground">
              Last snapshot: {stampLabel(memory.scratchpadSnapshot, yearIndex)}{' '}
              · filed in the archive as Notes · scratchpad.
            </p>
          )}
          {updateAction === undefined || !updateAction.available ? null : (
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                onOpenAction(
                  updateAction.id,
                  memory.scratchpad.length === 0
                    ? {}
                    : { scratchpad: memory.scratchpad },
                )
              }
            >
              Edit scratchpad…
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
