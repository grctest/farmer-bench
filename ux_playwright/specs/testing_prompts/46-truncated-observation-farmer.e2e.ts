import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  keyboardShortcuts,
  noOverflow360,
} from '../../support/probes.ts';

/**
 * Truncated-observation farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a new Signal drill card on the Journal desk.
 * It shows the day view as a stack of notice chips with a budget meter, a
 * "bury a critical alert" control, and a pinned row for the critical item and
 * its enabling action. The Inbox and Alerts tab show the same items unranked
 * so the student can compare ranked versus raw.
 *
 * Analysis (Partially supported): the engine already records a full truncation
 * witness and the History desk's Advisor view renders most of it (chars,
 * dropped alerts, critical ids, deadline ids, enabling tools, trim order), and
 * the Journal Notices tab states the engine total, the dropped count and the
 * visible slice; but there is no Signal drill, budget meter, bury control,
 * raw-versus-ranked comparison or tool-name survival list.
 */
const prompt = loadPrompt('testing_prompts/46-truncated-observation-farmer.md');

/** The Journal tray's Notices tab, the honest notice slice. */
async function journalNotices(page: Page): Promise<Locator> {
  await openTray(page, 'Journal');
  await page.getByRole('button', { name: /^notices \(/ }).click();
  const notices = page.getByRole('region', { name: 'Journal notices' });
  await expect(notices).toBeVisible();
  return notices;
}

/** The History desk's Advisor view, which renders the truncation witness. */
async function advisorView(page: Page): Promise<Locator> {
  await openOffice(page, 'History');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office.getByRole('tab', { name: 'Advisor view' }).click();
  await expect(
    office.getByRole('tab', { name: 'Advisor view' }),
  ).toHaveAttribute('aria-selected', 'true');
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A buried critical alert survives with its enabling tool inside the documented caps.', async ({
    page,
  }) => {
    await startFarm(page);
    const notices = await journalNotices(page);
    // The engine's total, the visible slice and the cap are stated.
    await expect(notices.getByText(/notices/).first()).toBeVisible();
    await expect(notices.getByText(/showing \d+ of \d+/)).toBeVisible();
    const office = await advisorView(page);
    await expect(
      office.getByText(/No provider turns recorded yet|Largest prompt/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no Signal drill, no notice stack and no critical pin pairing a buried alert with its enabling tool - the Advisor view prints dropped ids under separate badges with no reachability check',
    );
    await expect(notices.getByText(/survived with its tool/i)).toBeVisible();
  });

  test('No more than the documented number of critical alerts or deadlines are dropped.', async ({
    page,
  }) => {
    await startFarm(page);
    const notices = await journalNotices(page);
    await expect(notices.getByText(/sorted by id/)).toBeVisible();
    test.fail(
      true,
      'gap: no flood can be generated and no dropped-critical count is published anywhere - the Notices tab states the raw dropped total, not criticals and deadlines against a documented ceiling',
    );
    await expect(notices.getByText(/critical dropped:? 0/i)).toBeVisible();
    await expect(notices.getByText(/deadlines? dropped/i)).toBeVisible();
  });

  test('The 25-notice cap ranks by severity and deadline, not insertion order.', async ({
    page,
  }) => {
    await startFarm(page);
    const notices = await journalNotices(page);
    // The current slice is honest that it is ordered by id, not severity.
    await expect(notices.getByText(/sorted by id/)).toBeVisible();
    test.fail(
      true,
      'gap: the 25-notice cap is a bare slice and the Notices tab shows no severity mix and no reason per item - the visible order is id order, so severity and deadline ranking cannot be compared with insertion order',
    );
    await expect(notices.getByText(/ranked by severity and deadline/i)).toBeVisible();
    await expect(notices.getByText(/severity/i).first()).toBeVisible();
  });

  test('Truncation never exceeds the 12,000-character budget or cuts below the 4,000-character floor.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await advisorView(page);
    await expect(
      office.getByText(/No provider turns recorded yet|Largest prompt/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no budget meter shows the 12,000-character budget or the 4,000-character floor together and no truncation can be run - the floor is a server constant that never crosses to the UI',
    );
    await expect(office.getByText(/12,000 characters/)).toBeVisible();
    await expect(office.getByText(/4,000-character floor/)).toBeVisible();
  });

  test('Every dropped item is listed with a reason and remains in the inbox.', async ({
    page,
  }) => {
    await startFarm(page);
    const notices = await journalNotices(page);
    await expect(notices.getByText(/showing \d+ of \d+/)).toBeVisible();
    await page.getByRole('button', { name: /^inbox \(/ }).click();
    await expect(
      page.getByRole('region', { name: 'Journal inbox' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no dropped-item list with a per-item reason exists - the Notices tab only prints the aggregate dropped count and the trim section order, so a truncated item is not kept with its record and reason',
    );
    await expect(notices.getByText(/dropped.*because/i)).toBeVisible();
  });

  test('No raw tool name, JSON or internal prompt key appears on the drill surface; a tool is named by its player-facing label and its survival is a word ("survived", "cut").', async ({
    page,
  }) => {
    await startFarm(page);
    const notices = await journalNotices(page);
    const text = await notices.innerText();
    expect(text, 'the notices surface shows no raw JSON').not.toMatch(
      /[{[]\s*"[^"]+"\s*:/,
    );
    test.fail(
      true,
      'gap: there is no drill surface, no player-facing tool label and no survived/cut wording - the notice row prints the enabling tool name in mono',
    );
    await expect(
      notices.getByText(/survived with its tool|cut at the cap/i).first(),
    ).toBeVisible();
  });

  test('Noise count and severity mix are bounded with visible totals, the character count is unit-labelled with grouped digits, and every projected number is marked as an estimate; an unpublished cap reads "unavailable", not 0.', async ({
    page,
  }) => {
    await startFarm(page);
    const notices = await journalNotices(page);
    await expect(notices.getByText(/notices/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no noise-count or severity-mix controls exist, and no character count or projected estimate is shown - a cap that is not published cannot read "unavailable" because no cap is shown at all',
    );
    await expect(notices.getByText(/characters used/i)).toBeVisible();
    await expect(notices.getByText(/severity mix/i)).toBeVisible();
    await expect(notices.getByText(/\(est\.\)|\(estimate\)/i).first()).toBeVisible();
  });

  test('The predicted outcome (notices, characters, critical at risk) is shown before the flood runs, and the summary after it replaces the projection rather than sitting beside it.', async ({
    page,
  }) => {
    await startFarm(page);
    const notices = await journalNotices(page);
    await expect(notices.getByText(/notices/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no flood can be previewed or run, so there is neither a projection nor a summary that replaces it',
    );
    await expect(notices.getByText(/projected:.*notices/i)).toBeVisible();
    await expect(notices.getByText(/1 critical at risk/i)).toBeVisible();
  });

  test('Dropped chips keep their reason in text and stay 44 px targets; severity and truncation are never colour alone.', async ({
    page,
  }) => {
    await startFarm(page);
    const notices = await journalNotices(page);
    await expect(notices.getByText(/notices/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there are no notice chips or dropped chips, so neither the reason text nor the 44 px target can be checked, and severity is not shown at all',
    );
    await expect(notices.getByText(/severity mix/i)).toBeVisible();
    await expect(notices.getByText(/critical|warning|info/).first()).toBeVisible();
  });

  test('Escape exits the drill and returns focus to the Signal drill card; the fixed seed is shown and replayable.', async ({
    page,
  }) => {
    await startFarm(page);
    // The journal keyboard path already works: ? opens help, j opens the
    // journal and h returns home.
    await keyboardShortcuts(page);
    await openTray(page, 'Journal');
    test.fail(
      true,
      'gap: there is no Signal drill card to open or return focus to, and no fixed-seed footer with a replay action',
    );
    await page.keyboard.press('Escape');
    await expect(
      page.getByRole('button', { name: /replay this flood/i }),
    ).toBeVisible();
  });

  test('At 360 px the budget meter and notice stack do not overflow horizontally, and an axe scan of the drill reports no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await advisorView(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no budget meter or notice stack and no drill to scan with axe; only the Advisor view empty state can be measured',
    );
    await expect(office.getByText(/budget meter/i)).toBeVisible();
  });

  test('A test names the behaviour: overfilling the notice list still keeps a buried critical alert and its enabling tool inside the caps, and the summary counts zero dropped criticals.', async ({
    page,
  }) => {
    await startFarm(page);
    const notices = await journalNotices(page);
    await expect(notices.getByText(/showing \d+ of \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: the flood cannot be run, so the buried alert, its tool and the zero-dropped-critical summary cannot be exercised',
    );
    await expect(notices.getByText(/kept.*dropped.*pinned/i)).toBeVisible();
    await expect(notices.getByText(/critical dropped:? 0/i)).toBeVisible();
  });
});
