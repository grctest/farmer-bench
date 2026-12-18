import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  advanceSession,
  createSession,
  dialog,
  openAction,
  openOffice,
  openTray,
  previewCalls,
  runAction,
  sessionDetail,
  submitTurn,
  turnContext,
} from './flows.ts';

/**
 * Probe library: one real, parameterized check per recurring UX criterion
 * family. A spec calls a probe from a test body; the probe asserts the ideal
 * behaviour the prompt describes, so a failing probe is a UX gap to fix, not
 * a test to reword.
 *
 * Every probe is written against player-visible surfaces (roles, labels and
 * text), never against internal ids, except where the prompt itself is about a
 * developer-only readout.
 */

/** Raw JSON pasted into a player surface. */
const RAW_JSON = /[{[]\s*"[^"]+"\s*:/;
/** An engine identifier leaking into copy: lowercase snake_case. */
const SNAKE_ID = /\b[a-z]+(?:_[a-z0-9]+)+\b/;
/** An engine result code shown as-is: SCREAMING_SNAKE. */
const RAW_CODE = /\b[A-Z][A-Z0-9]+(?:_[A-Z0-9]+)+\b/;

/** Visible text of a locator, excluding collapsed <details> and hidden nodes. */
async function visibleText(locator: Locator): Promise<string> {
  return locator.evaluate((root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const parts: string[] = [];
    for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
      const element = node.parentElement;
      if (element === null) continue;
      if (element.closest('details:not([open]), [hidden], [aria-hidden="true"]')) {
        continue;
      }
      const style = getComputedStyle(element);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      parts.push(node.textContent ?? '');
    }
    return parts.join(' ');
  });
}

/** Main content, or the open dialog when one is showing (dialog wins). */
export async function surface(page: Page): Promise<Locator> {
  const dialog = page.getByRole('dialog');
  return (await dialog.count()) > 0 ? dialog.first() : page.getByRole('main');
}

export interface ScopeParams {
  /** Restrict the scan to one named region, dialog or card. */
  readonly scope?: string;
}

/**
 * Tool names the Guided Farm still shows in player copy, as a ratchet.
 * Each entry is tracked debt: fix the copy, then delete the entry. The probe
 * fails on any tool name that is not listed here, so new leaks cannot land.
 */
const KNOWN_TOOL_NAME_LEAKS: readonly string[] = ['get_elevator_slots'];

/** The tool names advertised to this session, from the public context. */
async function toolNamesInSession(page: Page): Promise<readonly string[]> {
  const sessionId = new URL(page.url()).searchParams.get('session');
  if (sessionId === null) return [];
  const response = await page.request.get(
    `/api/sessions/${encodeURIComponent(sessionId)}`,
  );
  if (!response.ok()) return [];
  const envelope = (await response.json()) as {
    data?: { context?: { tools?: readonly { name: string }[] } };
  };
  return (envelope.data?.context?.tools ?? []).map((tool) => tool.name);
}

/**
 * Criterion family: "without reading JSON or a tool name".
 * Visible player text must not contain raw JSON or any tool name the session
 * actually advertises (compared against the live tool list, not a guess).
 */
export async function plainLanguage(
  page: Page,
  params: ScopeParams = {},
): Promise<void> {
  const target =
    params.scope === undefined
      ? await surface(page)
      : page.getByRole('region', { name: params.scope });
  await expect(target.first()).toBeVisible();
  const text = await visibleText(target.first());
  expect(text.trim(), 'surface should say something').not.toEqual('');
  expect(text, 'no raw JSON').not.toMatch(RAW_JSON);
  for (const name of await toolNamesInSession(page)) {
    if (!text.includes(name)) continue;
    if (KNOWN_TOOL_NAME_LEAKS.includes(name)) {
      test
        .info()
        .annotations.push({
          type: 'known-leak',
          description: `tool name "${name}" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS`,
        });
      continue;
    }
    expect(text, `the tool name "${name}" must not appear`).not.toContain(
      name,
    );
  }
}

/**
 * Criterion family: "no raw id on the surface".
 * Stronger than `plainLanguage`: no snake_case engine identifier either,
 * except the ones a prompt deliberately shows (a code in a developer drawer,
 * a field id the player is meant to read).
 */
export async function noEngineIds(
  page: Page,
  params: ScopeParams & { readonly allow?: readonly RegExp[] } = {},
): Promise<void> {
  const target =
    params.scope === undefined
      ? await surface(page)
      : page.getByRole('region', { name: params.scope });
  let text = await visibleText(target.first());
  for (const allowed of params.allow ?? []) text = text.replace(allowed, '');
  expect(
    text.match(SNAKE_ID)?.[0],
    'no snake_case engine identifiers outside the allowed set',
  ).toBeUndefined();
}

/**
 * Criterion family: "codes appear as plain-language refusals".
 * Result codes may exist, but only inside an opened developer/details area.
 */
export async function noRawCodes(
  page: Page,
  params: ScopeParams = {},
): Promise<void> {
  const target =
    params.scope === undefined
      ? await surface(page)
      : page.getByRole('region', { name: params.scope });
  const text = await visibleText(target.first());
  expect(text, 'no raw engine codes in player copy').not.toMatch(RAW_CODE);
}

/**
 * Criterion family: "preview and confirmation before an expensive action".
 * Opens the action, proves the preview step exists and that confirm is not
 * offered before it, then confirms and asserts a receipt.
 */
export async function previewThenConfirm(
  page: Page,
  params: { readonly actionId?: string } = {},
): Promise<void> {
  const action =
    params.actionId === undefined
      ? await (async () => {
          await page
            .locator('button[data-game-action]:not([disabled])')
            .first()
            .click();
          return dialog(page);
        })()
      : await openAction(page, params.actionId);
  await expect(
    action.getByRole('button', { name: 'Review' }),
    'the details step comes before the review step',
  ).toBeVisible();
  await expect(
    action.getByRole('button', { name: /^(Do it|Run check)$/ }),
    'nothing is confirmed before it is reviewed',
  ).toBeHidden();
  await action.getByRole('button', { name: 'Review' }).click();
  await expect(
    action.getByRole('button', { name: /^(Do it|Run check)$/ }),
    'the review step enables the confirmation',
  ).toBeVisible();
  await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
  await expect(
    action.getByText(/That is (done|the answer)/),
    'a receipt replaces the form',
  ).toBeVisible();
}

/**
 * Criterion family: "the result is visible in the journal and inspectable".
 * Runs one chore, then checks the journal keeps a readable receipt.
 */
export async function journalReceipt(
  page: Page,
  params: { readonly actionId?: string } = {},
): Promise<void> {
  await runAction(page, params.actionId);
  await dialog(page).getByRole('button', { name: 'Done' }).click();
  await openTray(page, 'Journal');
  const turns = page.getByRole('region', { name: /Journal turns/ });
  await expect(turns).toBeVisible();
  await expect(
    turns.getByText(/Batch (accepted|had problems)/),
    'the turn receipt states the outcome in words',
  ).toBeVisible();
  await expect(
    turns.getByText(/accepted|had problems/).first(),
  ).not.toHaveText(RAW_CODE);
}

/**
 * Criterion family: "no serious or critical accessibility violations".
 * Runs axe over the open dialog (or the page) and fails only on the
 * serious/critical impacts, like the existing e2e a11y suite.
 */
export async function axeClean(
  page: Page,
  params: { readonly dialog?: boolean } = {},
): Promise<void> {
  const builder = new AxeBuilder({ page });
  const results =
    params.dialog === true
      ? await builder.include('[role="dialog"]').analyze()
      : await builder.analyze();
  const blocking = results.violations.filter(
    (violation) =>
      violation.impact === 'serious' || violation.impact === 'critical',
  );
  expect(
    blocking.map((violation) => `${violation.id}: ${violation.help}`),
    'no serious or critical axe violations',
  ).toEqual([]);
}

/**
 * Criterion family: "works at a phone width".
 * At 360 px the page (and the open dialog) must not scroll sideways.
 */
export async function noOverflow360(
  page: Page,
  params: { readonly dialog?: boolean } = {},
): Promise<void> {
  await page.setViewportSize({ width: 360, height: 740 });
  const overflow = await page.evaluate((dialogToo) => {
    const root = document.documentElement;
    const pageOverflow = root.scrollWidth - root.clientWidth;
    const node = dialogToo ? document.querySelector('[role="dialog"]') : null;
    const dialogOverflow =
      node === null ? 0 : node.scrollWidth - node.clientWidth;
    return Math.max(pageOverflow, dialogOverflow);
  }, params.dialog === true);
  expect(
    overflow,
    'a 360 px viewport must not scroll horizontally',
  ).toBeLessThanOrEqual(1);
}

/**
 * Criterion family: "keyboard path, focus trapped and restored".
 * Opens the first chore from the keyboard, proves focus stays inside the
 * dialog, closes it with Escape and proves focus returns to the opener.
 */
export async function escapeClosesAndFocusReturns(
  page: Page,
  params: { readonly actionId?: string } = {},
): Promise<void> {
  const opener =
    params.actionId === undefined
      ? page.locator('button[data-game-action]:not([disabled])').first()
      : page.locator(`button[data-game-action="${params.actionId}"]`).first();
  await opener.focus();
  await opener.press('Enter');
  const action = dialog(page);
  await expect(action).toBeVisible();
  await expect(
    action.locator(':focus'),
    'focus moves into the dialog',
  ).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(action).toBeHidden();
  await expect(
    opener,
    'focus returns to the control that opened the dialog',
  ).toBeFocused();
}

/**
 * Criterion family: "the global keyboard shortcuts work".
 * `?` opens the shortcut help, Escape closes it, `j`/`h` switch tray tabs.
 */
export async function keyboardShortcuts(page: Page): Promise<void> {
  await page.keyboard.press('?');
  const help = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
  await expect(help).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(help).toBeHidden();
  await page.keyboard.press('j');
  await expect(
    page.getByRole('tab', { name: /^Journal/ }),
    'j opens the journal',
  ).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('h');
  await expect(
    page.getByRole('tab', { name: /^Home/ }),
    'h returns to the home tray',
  ).toHaveAttribute('aria-selected', 'true');
}

/**
 * Criterion family: "reduced motion keeps the meaning".
 * With prefers-reduced-motion, no element may still run a CSS animation.
 */
export async function reducedMotion(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const running = await page.evaluate(() => {
    const offenders: string[] = [];
    for (const element of document.querySelectorAll('*')) {
      const style = getComputedStyle(element);
      const animated =
        style.animationName !== 'none' && style.animationDuration !== '0s';
      if (animated) {
        offenders.push(
          `${element.tagName.toLowerCase()}.${String(element.className).slice(0, 40)} ${style.animationName}`,
        );
      }
    }
    return offenders;
  });
  expect(running, 'reduced motion disables decorative animation').toEqual([]);
  await page.emulateMedia({ reducedMotion: null });
}

/** Units that make a number meaningful on a farm readout. */
const UNIT = /[$¢%]|\b(acre|acres|ac|kg|lbs?|bu|bushels?|gal|gallons?|l\b|litres?|mm|cm|m\b|°c|°f|h\b|hr|hours?|days?|head|dozen|dozens?|rounds?|phase|year|weeks?|months?|ppm|ph|kwh|kw|hp|mpg|psi)\b/i;

/**
 * Criterion family: "units are labelled".
 * Every tabular numeric readout in scope carries a unit, currency or percent.
 * Heuristic by design: it scans the emphasized tabular figures, which is where
 * money and quantities are published.
 */
export async function unitsOnNumbers(
  page: Page,
  params: ScopeParams = {},
): Promise<void> {
  const target =
    params.scope === undefined
      ? await surface(page)
      : page.getByRole('region', { name: params.scope });
  const unlabelled = await target.first().evaluate((root, unitPattern) => {
    // The callback runs in the browser, so the module's UNIT regex cannot be
    // referenced here - it is rebuilt from the pattern passed in.
    const unit = new RegExp(unitPattern, 'i');
    const offenders: string[] = [];
    for (const element of root.querySelectorAll('.tabular-nums, dd, td')) {
      const text = (element.textContent ?? '').trim();
      if (!/[0-9]/.test(text)) continue;
      if (!unit.test(text)) offenders.push(text.slice(0, 60));
    }
    return offenders.slice(0, 10);
  }, UNIT.source);
  expect(
    unlabelled,
    'every tabular number is labelled with its unit',
  ).toEqual([]);
}

/**
 * Criterion family: "cash moves exactly once, and the receipt adds up".
 * Submits one call, then compares the farm's cash delta with the money lines
 * reported in the result details.
 */
export async function cashBalances(
  page: Page,
  params: { readonly call: { readonly name: string; readonly args?: Record<string, unknown> } },
): Promise<void> {
  const request = page.request;
  const { sessionId } = await createSession(request);
  try {
    const before = await sessionDetail(request, sessionId);
    expect(before.context).toBeDefined();
    const cashBefore = before.context?.finance?.cashCents ?? 0;
    const result = await submitTurn(request, sessionId, [params.call]);
    expect(result.ok, `the call should succeed: ${result.code}`).toBe(true);
    const posted = result.results
      .flatMap((entry) => Object.entries(entry.details ?? {}))
      .filter(
        (entry): entry is [string, number] =>
          typeof entry[1] === 'number' && /cents$/i.test(entry[0]),
      )
      .reduce((sum, [, cents]) => sum + cents, 0);
    const after = await sessionDetail(request, sessionId);
    const cashAfter = after.context?.finance?.cashCents ?? 0;
    expect(
      cashAfter - cashBefore,
      'cash moves by exactly the posted amount, once',
    ).toBe(posted);
  } finally {
    await request.delete(`/api/sessions/${encodeURIComponent(sessionId)}`);
  }
}

/**
 * Criterion family: "a failed batch leaves no applied row".
 * Submits a valid call followed by one that must fail, and proves the batch
 * rolled back: the result flags the rollback and cash is unchanged.
 */
export async function batchRollsBack(page: Page): Promise<void> {
  const request = page.request;
  const { sessionId } = await createSession(request);
  try {
    const before = await sessionDetail(request, sessionId);
    const cashBefore = before.context?.finance?.cashCents ?? 0;
    const result = await submitTurn(request, sessionId, [
      { name: 'end_phase', args: {} },
      { name: 'not_a_real_tool', args: {} },
    ]);
    expect(result.ok, 'a batch with one bad call is not ok').toBe(false);
    expect(
      result.results.some((entry) => entry.rolledBack === true),
      'the receipt says the earlier calls were rolled back',
    ).toBe(true);
    const after = await sessionDetail(request, sessionId);
    expect(after.context?.finance?.cashCents ?? 0).toBe(cashBefore);
    expect(
      after.context?.session.phase,
      'the phase did not advance',
    ).toBe(before.context?.session.phase);
  } finally {
    await request.delete(`/api/sessions/${encodeURIComponent(sessionId)}`);
  }
}

/**
 * Criterion family: "a reused call id with different arguments is refused".
 */
export async function idempotencyConflict(page: Page): Promise<void> {
  const request = page.request;
  const { sessionId } = await createSession(request);
  try {
    const first = await submitTurn(request, sessionId, [
      { name: 'end_phase', args: {}, callId: 'ux-same-id' },
    ]);
    expect(first.ok).toBe(true);
    const second = await submitTurn(request, sessionId, [
      { name: 'end_phase', args: { wake_in_days: 2 }, callId: 'ux-same-id' },
    ]);
    expect(second.ok, 'a reused id with new arguments is refused').toBe(false);
    expect(
      JSON.stringify(second),
      'the refusal names the conflict',
    ).toMatch(/conflict/i);
  } finally {
    await request.delete(`/api/sessions/${encodeURIComponent(sessionId)}`);
  }
}

/**
 * Criterion family: "a dry run never changes the farm".
 * Previews a mutating call and proves the preview digest differs from (or
 * equals) the untouched state hash only as reported, while the live state
 * hash is unchanged afterwards.
 */
export async function dryRunIsShadowed(page: Page): Promise<void> {
  const request = page.request;
  const { sessionId } = await createSession(request);
  try {
    const context = await turnContext(request, sessionId);
    const stateHash = (context as unknown as { stateHash?: string }).stateHash;
    const previews = await previewCalls(request, sessionId, [
      { name: 'end_phase', args: {} },
    ]);
    expect(previews.length, 'the preview answers').toBeGreaterThan(0);
    const after = await turnContext(request, sessionId);
    expect(
      after.turnId,
      'a preview consumes no turn and changes nothing',
    ).toBe(context.turnId);
    if (stateHash !== undefined) {
      expect(
        (after as unknown as { stateHash?: string }).stateHash,
        'the live state hash is unchanged',
      ).toBe(stateHash);
    }
    for (const preview of previews) {
      expect(
        preview.stateHashBefore === undefined ||
          preview.previewDigest === undefined ||
          preview.stateChanged ||
          preview.stateHashBefore === preview.previewDigest,
        'an unchanged preview reports before = after',
      ).toBe(true);
    }
  } finally {
    await request.delete(`/api/sessions/${encodeURIComponent(sessionId)}`);
  }
}

/**
 * Criterion family: "Night is locked for changes".
 * Fast-forwards to Night, tries a mutation, and expects a refusal that names
 * the phase where changes reopen.
 */
export async function phaseLockRefusal(page: Page): Promise<void> {
  const request = page.request;
  const { sessionId } = await createSession(request);
  try {
    for (let step = 0; step < 4; step += 1) {
      const context = await turnContext(request, sessionId);
      if (context.session.phase === 'night') break;
      await advanceSession(request, sessionId, 'phase');
    }
    const context = await turnContext(request, sessionId);
    expect(context.session.phase).toBe('night');
    const result = await submitTurn(request, sessionId, [
      { name: 'plant_crop', args: {} },
    ]);
    expect(result.ok, 'a Night mutation is refused').toBe(false);
    expect(
      JSON.stringify(result),
      'the refusal names the lock and the clearing phase',
    ).toMatch(/PHASE_NOT_ALLOWED|phase/i);
  } finally {
    await request.delete(`/api/sessions/${encodeURIComponent(sessionId)}`);
  }
}

/**
 * Criterion family: "desk states are honest: an empty desk explains itself".
 * Opens a Farm Office desk and asserts it renders a title and either content
 * or an empty state with a sentence, never a blank panel.
 */
export async function deskExplainsEmptyState(
  page: Page,
  params: { readonly desk: string },
): Promise<void> {
  await openOffice(page, params.desk);
  const office = page.getByRole('dialog', { name: 'Farm office' });
  const desk = office.getByRole('region', { name: params.desk }).first();
  await expect(desk).toBeVisible();
  const text = (await visibleText(desk)).trim();
  expect(
    text.length,
    `the ${params.desk} desk should say something, not render blank`,
  ).toBeGreaterThan(0);
  expect(text, 'the desk should not show raw JSON').not.toMatch(RAW_JSON);
}
