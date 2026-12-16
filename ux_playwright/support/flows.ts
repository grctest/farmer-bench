import { expect, type APIRequestContext, type Page } from '@playwright/test';

/**
 * Navigation and session helpers shared by every spec.
 *
 * Two ways to reach a game state:
 * - through the UI (`startFarm`, `openAction`, `runFirstChore`), which is what
 *   a player actually does and therefore what most criteria are about;
 * - through the same JSON API the UI calls (`createSession`, `submitTurn`,
 *   `advanceSession`), for fast-forwarding into a state a prompt describes
 *   (a seeded day, a finished year) without clicking through it.
 *
 * The API helpers use the page's request context, so they share the server
 * origin and any operator token the page itself would use.
 */

export interface FarmOptions {
  /** Farm name shown in the HUD. */
  readonly name?: string;
  /** Seed for a reproducible opening; omit for the server default. */
  readonly seed?: string;
  /** Horizon in days; omit for the default full year. */
  readonly days?: number;
}

/**
 * Stop every unfinished session. The API allows four active farms at a time,
 * and the suite runs against an isolated data directory, so cleaning up
 * through the same API the UI uses is always safe here.
 */
export async function stopAllSessions(
  request: APIRequestContext,
): Promise<void> {
  const response = await request.get('/api/sessions');
  if (!response.ok()) return;
  const envelope = (await response.json()) as {
    data?: { sessions?: readonly { sessionId: string; status: string }[] };
  };
  for (const session of envelope.data?.sessions ?? []) {
    if (session.status === 'completed' || session.status === 'failed') {
      continue;
    }
    await request
      .delete(`/api/sessions/${encodeURIComponent(session.sessionId)}`)
      .catch(() => undefined);
  }
}

/** Open `/game` and start a fresh scored farm, dismissing the welcome card. */
export async function startFarm(
  page: Page,
  options: FarmOptions = {},
): Promise<void> {
  await stopAllSessions(page.request);
  await page.goto('/game');
  await expect(
    page.getByRole('heading', { name: 'Run a farm for a year.' }),
  ).toBeVisible();
  // The start button is server-rendered enabled; a click before the island
  // hydrates is dropped and the welcome dialog never appears. Astro removes
  // the `ssr` attribute from an island once it has hydrated.
  await page
    .locator('astro-island[component-export="GameScreen"][ssr]')
    .waitFor({ state: 'detached', timeout: 20_000 })
    .catch(() => undefined);
  await page
    .getByLabel('Farm name')
    .fill(options.name ?? `UX Acres ${Date.now()}`);
  if (options.days !== undefined) {
    await page.getByText('Starting conditions').click();
    await page.getByLabel('Horizon (days)').fill(String(options.days));
  }
  if (options.seed !== undefined) {
    await page.getByText('Starting conditions').click();
    await page.getByLabel('Seed (optional)').fill(options.seed);
  }
  await page.getByRole('button', { name: 'Start farming' }).click();
  const welcome = page.getByRole('dialog');
  await expect(welcome).toBeVisible();
  await welcome.getByRole('button', { name: 'Start farming' }).click();
  await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
}

/** Read the unwrapped `data` payload of one API envelope. */
async function apiData<T>(
  request: APIRequestContext,
  method: 'get' | 'post' | 'delete',
  path: string,
  body?: unknown,
): Promise<T> {
  const response =
    method === 'get'
      ? await request.get(`/api${path}`)
      : method === 'delete'
        ? await request.delete(`/api${path}`)
        : await request.post(`/api${path}`, {
            ...(body === undefined ? {} : { data: body }),
          });
  expect(
    response.ok(),
    `${method.toUpperCase()} ${path} failed with ${response.status()}: ${await response.text()}`,
  ).toBe(true);
  const envelope = (await response.json()) as { data: T };
  return envelope.data;
}

export interface SessionHandle {
  readonly sessionId: string;
}

/** Create a manual human session through the API. */
export async function createSession(
  request: APIRequestContext,
  body: {
    readonly participant?: string;
    readonly seed?: string;
    readonly days?: number;
    readonly practice?: boolean;
  } = {},
): Promise<SessionHandle> {
  const data = await apiData<{ session: { sessionId: string } }>(
    request,
    'post',
    '/sessions',
    { mode: 'manual', participant: 'ux-playwright', ...body },
  );
  return { sessionId: data.session.sessionId };
}

export interface TurnContextView {
  readonly turnId: string;
  readonly session: {
    readonly day: number;
    readonly phase: string;
    readonly roundsLeft: number;
  };
  readonly finance?: { readonly cashCents?: number };
  readonly tools?: readonly {
    readonly name: string;
    readonly available: boolean;
    readonly phase: string;
    readonly readOnly: boolean;
    readonly acceptsDryRun: boolean;
  }[];
  readonly records?: readonly {
    readonly kind: string;
    readonly id: string;
    readonly label?: string;
  }[];
}

export interface SessionDetailView {
  readonly context?: TurnContextView;
  readonly inbox?: readonly unknown[];
}

/** GET /api/sessions/:id - the session plus its live turn context. */
export async function sessionDetail(
  request: APIRequestContext,
  sessionId: string,
): Promise<SessionDetailView> {
  return apiData<SessionDetailView>(
    request,
    'get',
    `/sessions/${encodeURIComponent(sessionId)}`,
  );
}

/** The live turn context, which carries the turn id a submission needs. */
export async function turnContext(
  request: APIRequestContext,
  sessionId: string,
): Promise<TurnContextView> {
  const detail = await sessionDetail(request, sessionId);
  expect(detail.context, 'the session should publish a turn context').toBeDefined();
  return detail.context as TurnContextView;
}

export interface CallSpec {
  readonly name: string;
  readonly args?: Record<string, unknown>;
  readonly callId?: string;
}

export interface TurnResultView {
  readonly ok: boolean;
  readonly code: string;
  readonly results: readonly {
    readonly name?: string;
    readonly ok: boolean;
    readonly code?: string;
    readonly message?: string;
    readonly rolledBack?: boolean;
    readonly dedupeOutcome?: string;
    readonly ignoredArgs?: readonly string[];
    readonly details?: Record<string, unknown>;
    /** Canonical state hash after this call, when the dispatcher reports it. */
    readonly stateHash?: string;
    /** Canonical state hash before this call, for previews and rollbacks. */
    readonly stateHashBefore?: string;
    /** Index of the call that failed a batch, when one did. */
    readonly failedIndex?: number;
  }[];
}

/** Submit one turn of calls through the API, as the action dialog would. */
export async function submitTurn(
  request: APIRequestContext,
  sessionId: string,
  calls: readonly CallSpec[],
): Promise<TurnResultView> {
  const context = await turnContext(request, sessionId);
  const data = await apiData<{ result: TurnResultView }>(
    request,
    'post',
    `/sessions/${encodeURIComponent(sessionId)}/turn`,
    {
      turnId: context.turnId,
      calls: calls.map((call) => ({
        name: call.name,
        args: call.args ?? {},
        ...(call.callId === undefined ? {} : { callId: call.callId }),
      })),
    },
  );
  return data.result;
}

export interface PreviewResultView {
  readonly name: string;
  readonly ok: boolean;
  readonly stateChanged: boolean;
  readonly previewDigest?: string;
  readonly stateHashBefore?: string;
  readonly changedSections: readonly string[];
}

/** Preview calls against a copy of the farm, without committing anything. */
export async function previewCalls(
  request: APIRequestContext,
  sessionId: string,
  calls: readonly CallSpec[],
): Promise<readonly PreviewResultView[]> {
  const data = await apiData<{ results: readonly PreviewResultView[] }>(
    request,
    'post',
    `/sessions/${encodeURIComponent(sessionId)}/preview`,
    {
      calls: calls.map((call) => ({ name: call.name, args: call.args ?? {} })),
    },
  );
  return data.results;
}

/** Advance the clock through the API: one phase, one day or reflection. */
export async function advanceSession(
  request: APIRequestContext,
  sessionId: string,
  to: 'phase' | 'day' | 'reflection' = 'phase',
): Promise<void> {
  await apiData(request, 'post', `/sessions/${encodeURIComponent(sessionId)}/advance`, {
    to,
  });
}

/** Stop a session through the API (the UI's "End run"). */
export async function stopSession(
  request: APIRequestContext,
  sessionId: string,
): Promise<void> {
  await apiData(request, 'delete', `/sessions/${encodeURIComponent(sessionId)}`);
}

/** Open an existing session in Guided Farm. */
export async function openSession(page: Page, sessionId: string): Promise<void> {
  await page.goto(`/game?session=${encodeURIComponent(sessionId)}`);
  await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
}

/** The farm tray tab (Home, Journal, Quests, Crew, Plan). */
export function trayTab(
  page: Page,
  name: 'Home' | 'Journal' | 'Quests' | 'Crew' | 'Plan',
) {
  return page.getByRole('tab', { name: new RegExp(`^${name}`) });
}

/** Switch the farm tray to one tab. */
export async function openTray(
  page: Page,
  name: 'Home' | 'Journal' | 'Quests' | 'Crew' | 'Plan',
): Promise<void> {
  await trayTab(page, name).click();
}

/** Open the Farm Office dialog, optionally on a named desk tab. */
export async function openOffice(page: Page, tab?: string): Promise<void> {
  await page.getByRole('button', { name: 'Office', exact: true }).click();
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office).toBeVisible();
  if (tab !== undefined) {
    await office.getByRole('button', { name: tab, exact: true }).click();
  }
}

/** The currently open dialog. */
export function dialog(page: Page) {
  return page.getByRole('dialog');
}

/**
 * Open an action by its guided id, from the dock when it is offered and from
 * the "All farm tools" index otherwise. Returns the action dialog.
 */
export async function openAction(page: Page, actionId: string) {
  const chip = page.locator(`button[data-game-action="${actionId}"]`);
  if ((await chip.count()) > 0) {
    await chip.first().click();
  } else {
    await page.getByRole('button', { name: 'More tools' }).click();
    const index = page.getByRole('dialog', { name: 'All farm tools' });
    await expect(index).toBeVisible();
    const labels = await actionLabels(page);
    const label = labels[actionId];
    await index.getByRole('textbox', { name: 'Search tools' }).fill(label ?? actionId);
    await index.locator('ul button').first().click();
  }
  const action = page.getByRole('dialog').filter({ has: page.getByRole('button', { name: 'Review' }) });
  await expect(action).toBeVisible();
  return action;
}

/**
 * Guided action ids to their player-facing labels, derived from the dock and
 * the tool index on the live page (the catalog is server state, not a spec
 * constant).
 */
export async function actionLabels(
  page: Page,
): Promise<Record<string, string>> {
  return page.evaluate(() => {
    const out: Record<string, string> = {};
    for (const button of document.querySelectorAll<HTMLElement>(
      'button[data-game-action]',
    )) {
      const id = button.getAttribute('data-game-action');
      const label = button.querySelector('span')?.textContent?.trim();
      if (id !== null && label !== undefined) out[id] = label;
    }
    return out;
  });
}

/**
 * Open an action, review the preview and confirm it, then assert the receipt.
 * Returns the receipt text for further assertions.
 */
export async function runAction(
  page: Page,
  actionId?: string,
): Promise<string> {
  const action =
    actionId === undefined
      ? await (async () => {
          const chore = page
            .locator('button[data-game-action]:not([disabled])')
            .first();
          await chore.click();
          return page.getByRole('dialog');
        })()
      : await openAction(page, actionId);
  const review = action.getByRole('button', { name: 'Review' });
  await expect(review).toBeVisible();
  await review.click();
  const confirm = action.getByRole('button', { name: /^(Do it|Run check)$/ });
  await expect(confirm).toBeVisible();
  await confirm.click();
  const receipt = action.getByText(/That is (done|the answer)/);
  await expect(receipt).toBeVisible();
  return receipt.innerText();
}

/** Close the action dialog after a receipt. */
export async function closeAction(page: Page): Promise<void> {
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Done' }).click();
  await expect(dialog).toBeHidden();
}

/** Click the HUD's "Next phase →" control. */
export async function advancePhase(page: Page): Promise<void> {
  await page.getByRole('button', { name: /Next phase/ }).click();
}

/** Open the Rest dialog and advance exactly one day. */
export async function advanceDay(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Rest…' }).click();
  const sleep = page.getByRole('dialog', { name: 'Sleep' });
  await expect(sleep).toBeVisible();
  await sleep.getByRole('button', { name: /Next (day|morning)/ }).click();
}

/** End the current run through the UI. */
export async function endRun(page: Page): Promise<void> {
  const end = page.getByRole('button', { name: 'End run' });
  if (await end.isVisible().catch(() => false)) await end.click();
}
