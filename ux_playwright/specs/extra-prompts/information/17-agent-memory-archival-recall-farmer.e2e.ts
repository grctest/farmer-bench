import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { noOverflow360 } from '../../../support/probes.ts';

/**
 * Agent-memory archival recall - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Farm notebook card in the Records desk,
 * the "memory changed" journal line and the archive browser's overflow banner.
 *
 * Analysis (Partially supported): The farm notebook, a bounded archive page
 * with reason and stamp, an overflow banner with a count, reason filters, a
 * restore preview and a scratchpad card already exist; but there is no compare
 * view, no page-size control, no save receipt, no "memory changed" journal
 * line, and a dropped entry is counted in a banner rather than marked in place.
 *
 * Results (prompt_results/agent-extra-readiness/information/agent-memory-archival-recall-farmer):
 * verdict ready-with-findings across 5 audited stages; findings 1 high (M1
 * scratchpad overwrites are never archived), 2 medium (M2 archive pagination
 * can skip entries after overflow, M3 overflow is not visible in the prompt),
 * and 3 low (M4 key-order churn, M5 write-only memory_snapshot/tasks tables,
 * M6 offset paginators can skip on insertion). The 1,000-entry bounded archive
 * and day-boundary scratchpad clearing are real.
 */
const prompt = loadPrompt('extra-prompts/information/17-agent-memory-archival-recall-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every overwritten entry can be paged back with its reason and stamp.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Notebook' }).click();
    const notebook = office
      .locator('[data-slot="card"]')
      .filter({ hasText: 'Archive browser' })
      .first();
    await expect(
      notebook.getByText(/Nothing archived yet|retained entries are loaded/),
    ).toBeVisible();
    for (const entry of await notebook.locator('ul > li').all()) {
      await expect(entry.getByText(/overwritten|deleted/i).first()).toBeVisible();
      await expect(entry.getByText(/day \d+/i).first()).toBeVisible();
    }
  });

  test('Archive overflow is surfaced with a count, never silent.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Notebook' }).click();
    await expect(office.getByText('Farm notebook').first()).toBeVisible();
    test.fail(
      true,
      'gap: the overflow banner only exists after 1000 archived entries; a fresh run has no seeded overflow and no way to inspect the counted banner - M3 adds that the count is not even in the daily prompt memory digest',
    );
    await expect(office.getByText(/Archive overflow/i)).toBeVisible();
  });

  test('The scratchpad clears only at the day boundary and a stamped copy is kept.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Notebook' }).click();
    await expect(office.getByText('Scratchpad').first()).toBeVisible();
    await expect(
      office.getByText(/clear(s|ed)? at the end of the day/i).first(),
    ).toBeVisible();
    await expect(
      office.getByText(/stamped copy is kept|Last snapshot/i).first(),
    ).toBeVisible();
  });

  test('Sections, entries and the archive survive a persist and restore.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Notebook' }).click();
    await expect(office.getByText(/Save receipt:/)).toBeVisible();
    await expect(
      office.getByText(/not published - the run store saves the notebook/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the run store does not publish which entries persisted - the notebook prints "Save receipt: not published", so survival across a restore cannot be shown to the player; M5 adds that the memory_snapshot and tasks tables are written but never read',
    );
    await expect(office.getByText(/which entries persisted/i)).toBeVisible();
  });

  test('No raw section key, memory id, tool name or JSON appears on the notebook card, archive browser or compare view.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Notebook' }).click();
    const notebook = office
      .locator('[data-slot="card"]')
      .filter({ hasText: 'Farm notebook' })
      .first();
    const text = await notebook.innerText();
    expect(text, 'no JSON in the notebook').not.toMatch(/[{[]\s*"[^"]+"\s*:/);
    expect(text, 'no raw memory tool names').not.toMatch(/get_memory|update_memory/);
    test.fail(
      true,
      'gap: section entry ids and archive entry ids print raw in monospace, and there is no compare view',
    );
    await expect(notebook.locator('.font-mono')).toHaveCount(0);
    await expect(office.getByText(/compare versions/i)).toBeVisible();
  });

  test('Every archive entry shows its value, its reason in plain words and its day stamp; a dropped entry says "dropped", never blank.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Notebook' }).click();
    const browser = office
      .locator('[data-slot="card"]')
      .filter({ hasText: 'Archive browser' })
      .first();
    await expect(
      browser.getByText(/Nothing archived yet|retained entries are loaded/),
    ).toBeVisible();
    for (const entry of await browser.locator('ul > li').all()) {
      expect((await entry.innerText()).trim().length).toBeGreaterThan(0);
      await expect(entry.getByText(/overwritten|deleted/i).first()).toBeVisible();
      await expect(entry.getByText(/day \d+/i).first()).toBeVisible();
      await expect(entry.locator('pre')).not.toBeEmpty();
    }
    test.fail(
      true,
      'gap: a dropped entry is never listed at all - the archive can only mention it in the overflow banner, so its "dropped" state cannot be read',
    );
    await expect(browser.getByText(/dropped by overflow/i)).toBeVisible();
  });

  test('The overflow banner appears with a count as soon as entries drop, and the restore preview shows the value to be written before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Notebook' }).click();
    await expect(office.getByText('Archive browser').first()).toBeVisible();
    test.fail(
      true,
      'gap: no overflow is reachable in a fresh run, so the counted banner cannot be inspected; the restore preview only exists once an archived entry does - M2 shows the index cursor can skip entries when overflow drops from the front',
    );
    await expect(office.getByText(/entries were dropped/i)).toBeVisible();
  });

  test('The archive browser works at 360 px with no horizontal overflow and returns focus to the row when closed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Notebook' }).click();
    await expect(office.getByText('Archive browser').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no compare view or entry overlay to close, so focus return to the archive row cannot happen; page controls are also below 44 px',
    );
    await noOverflow360(page, { dialog: true });
    await expect(office.getByRole('button', { name: /compare/i }).first()).toBeVisible();
  });

  test('A test names the retention rule: paging back returns the previous value, and an overflow is counted, never silent.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Notebook' }).click();
    await expect(office.getByText('Archive browser').first()).toBeVisible();
    test.fail(
      true,
      'gap: paging is only offered when the archive exceeds one page and overflow is only counted after 1000 entries; a fresh run shows neither, so the retention rule is not demonstrable from the UI',
    );
    await expect(
      office.getByRole('button', { name: 'Page older entries' }),
    ).toBeVisible();
  });
});
