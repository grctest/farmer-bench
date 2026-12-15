import type { Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { advancePhase, openTray, sessionDetail } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Notice-cap farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Journal inbox and its notice feed, the
 * count badge, the "older notices" summary row, the notice detail popover, and
 * the day-recap notice total. A burst banner when the unread count jumps by
 * more than a handful in one phase.
 *
 * Analysis (Partially supported): the journal's Notices tab shows the engine's
 * total beside the visible slice, sorted by id, with dropped and actionable
 * counts, and the engine prioritizes actionable notices inside its 100-notice
 * cap; but the UI adds its own 10-row cap with no path to the rest, and there
 * is no older-notices summary, no action-only or entity filter, no notice
 * detail, no burst signal and nothing in the AI job view.
 */
const prompt = loadPrompt('extra-prompts/observability/02-notice-cap-farmer.md');

/** Open Journal > Notices. */
async function openNotices(page: Page): Promise<void> {
  await startFarm(page);
  await openTray(page, 'Journal');
  await page.getByRole('button', { name: /^notices/ }).click();
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The header states the total notice count and the visible count separately whenever they differ.', async ({
    page,
  }) => {
    await openNotices(page);
    const header = page
      .getByRole('region', { name: 'Journal notices' })
      .locator('p')
      .first();
    await expect(header).toContainText(/showing \d+ of \d+, sorted by id/);
    const sentence = await header.innerText();
    const total = Number(sentence.match(/(\d+) notices/)?.[1]);
    const kept = Number(sentence.match(/showing \d+ of (\d+)/)?.[1]);
    const shown = Number(sentence.match(/showing (\d+) of/)?.[1]);
    expect(shown, 'the visible count never exceeds the kept slice').toBeLessThanOrEqual(
      kept,
    );
    expect(kept, 'the kept slice never exceeds the engine total').toBeLessThanOrEqual(
      total,
    );
  });

  test('The visible slice is id-sorted and keeps the same order across phases.', async ({
    page,
  }) => {
    await openNotices(page);
    const region = page.getByRole('region', { name: 'Journal notices' });
    await expect(region.locator('p').first()).toContainText(/sorted by id/);
    const idsOf = async (): Promise<string[]> =>
      (await region.locator('li').allInnerTexts())
        .map((line) => line.trim().split(/\s+/)[0] ?? '')
        .filter((id) => id.length > 0);
    const before = await idsOf();
    await advancePhase(page);
    const after = await idsOf();
    expect(
      after.filter((id) => before.includes(id)),
      'the same ids keep the same order across phases',
    ).toEqual(before.filter((id) => after.includes(id)));
  });

  test('A notice dropped by the cap that carried an action is findable from the summary or the entity card.', async ({
    page,
  }) => {
    await openNotices(page);
    await expect(page.getByText(/sorted by id/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the header can report dropped and actionable counts, but there is no older-notices summary row and no entity card to find a dropped action',
    );
    await expect(page.getByText(/includes actions/i)).toBeVisible();
  });

  test('Distinct events do not collapse into one notice, and one event does not appear as duplicates.', async ({
    page,
  }) => {
    await openNotices(page);
    await expect(page.getByText(/sorted by id/).first()).toBeVisible();
    test.fail(
      true,
      'gap: notices are single rows with no merged-duplicate detail and no event identity to reconcile',
    );
    await expect(page.getByText(/one event, reported twice/i)).toBeVisible();
  });

  test('The inbox never labels or sorts notices by severity, since no severity field exists.', async ({
    page,
  }) => {
    await openNotices(page);
    // The feed states its id ordering and offers no severity control.
    await expect(page.getByText(/sorted by id/).first()).toBeVisible();
    await expect(
      page.getByRole('combobox', { name: /severity/i }),
    ).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^critical/ })).toHaveCount(0);
  });

  test("The total matches the engine's notice count, never the length of the capped list.", async ({
    page,
  }) => {
    await openNotices(page);
    const sessionId = new URL(page.url()).searchParams.get('session');
    expect(sessionId, 'the farm URL carries its session').not.toBeNull();
    const detail = await sessionDetail(page.request, sessionId ?? '');
    const context = detail.context as unknown as {
      noticeCount?: number;
      notices?: readonly unknown[];
    };
    const engineTotal = context.noticeCount ?? context.notices?.length ?? 0;
    const header = await page
      .getByRole('region', { name: 'Journal notices' })
      .locator('p')
      .first()
      .innerText();
    const shownTotal = Number(header.match(/(\d+)/)?.[1]);
    expect(shownTotal, 'the header total is the engine count').toBe(engineTotal);
  });

  test('Resolving a notice leaves a visible done row with its id and a journal link - a receipt, not a disappearance.', async ({
    page,
  }) => {
    await openNotices(page);
    await expect(page.getByText(/sorted by id/).first()).toBeVisible();
    test.fail(
      true,
      'gap: notices have no resolve action or done state; acting opens a tool and the notice row stays unchanged',
    );
    await expect(page.getByText(/resolved day \d+/)).toBeVisible();
  });

  test("The filter's id range is bounded by the total and the page size is capped with its maximum stated; no raw id is needed to act.", async ({
    page,
  }) => {
    await openNotices(page);
    await expect(page.getByText(/sorted by id/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the notices tab has no id-range or page-size controls, and enabling actions are shown as raw tool names in mono chips',
    );
    await expect(page.getByLabel(/page size/i)).toBeVisible();
  });

  test('At 360 px rows wrap without overflow, targets are 44 px, and axe is clean for serious/critical issues on the inbox and popover.', async ({
    page,
  }) => {
    await openNotices(page);
    await expect(page.getByText(/sorted by id/).first()).toBeVisible();
    await noOverflow360(page);
    await axeClean(page);
    test.fail(
      true,
      'gap: there is no notice detail popover, and 44 px targets are not enforced',
    );
    await expect(page.getByRole('dialog', { name: /notice/i })).toBeVisible();
  });

  test('A test names the cap: with more notices than the cap, the header shows both numbers and the same ids keep the same order across two phases.', async ({
    page,
  }) => {
    await openNotices(page);
    await expect(page.getByText(/sorted by id/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no seeded notice burst can push the feed past the cap on demand, so the capped case cannot be exercised',
    );
    await expect(page.getByText(/showing the latest/)).toBeVisible();
  });
});
