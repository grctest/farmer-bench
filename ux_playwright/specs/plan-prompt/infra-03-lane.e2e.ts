import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Lane - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Buildings & works` card, `Roads and access`
 * group. The lane row shows condition and `Inspect in N days`, with a `Field
 * access` chip. A blocked-work-order banner names the field and the lane. The
 * `Deadline wall` includes the inspection day.
 *
 * Analysis (Partially supported): a failed lane really blocks field work,
 * pauses work orders with a named reason and derates access through the
 * engine's field gate, and the Water & Energy desk shows the lane's condition,
 * due day and the paused order ids, but there is no per-field access panel, no
 * queue or resume verb, no calendar against harvest, no NAV receipt and no AI
 * watchlist.
 */
const prompt = loadPrompt('plan-prompt/infra-03-lane.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain why a failed lane stops field work.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Infrastructure watch', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the watch list shows field-access affects as a chip, but nothing explains that a failed lane blocks the field gate and pauses the work order itself',
    );
    await expect(office.getByText(/lane.*stops|stops.*field work/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The lane card shows condition, due day and served fields.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/condition \d+%/).first()).toBeVisible();
    await expect(office.getByText(/due day \d+/).first()).toBeVisible();
    test.fail(
      true,
      'gap: infrastructure asset rows carry no fieldId, so no lane card lists the fields it serves - only per-field water rows are shown',
    );
    await expect(office.getByText(/serves:? .*field/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Repair visibly reopens access and resumes queued work.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Water service', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no paused work order and no repair transition that reopens access and resumes the queue - Night may auto-resume it but the card never shows it',
    );
    await expect(office.getByText(/work (order )?resumed/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The blocked banner always names the lane and offers a next action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Infrastructure watch', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no lane is blocked in the opening, and the blocked banner that exists for a failed asset names the asset with one repair button rather than the lane with a next action',
    );
    await expect(
      office.getByRole('alert').filter({ hasText: /lane/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('NAV reflects condition once and recovers on repair.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('NAV breakdown', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the NAV breakdown shows no infrastructure line keyed to lane condition, so no once-only write-down or repair recovery is explained - NAV is priced inside scoring',
    );
    await expect(office.getByText(/recovered on repair/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A rejected action changes nothing.', async ({ page }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(request, sessionId, [
        { name: 'inspect_infrastructure_asset', args: {} },
      ]);
      expect(
        result.ok,
        'an inspection without an asset is refused',
      ).toBe(false);
      expect(
        JSON.stringify(result),
        'the refusal names the asset it could not find',
      ).toMatch(/UNKNOWN_ID|assetId/);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'the refused inspection posts no cash',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('The repair sheet shows machine, crew, days, cost and the fields reopened before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Infrastructure watch', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no repair sheet exists for a lane, so machine, crew, days, cost and reopened fields are never shown before a confirm - repair is a direct cash button',
    );
    await expect(office.getByText(/fields? reopened/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The blocked banner names the lane and the field and offers `Repair lane`, `Queue work` and `Choose another field`.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Infrastructure watch', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the banner only appears when an asset fails, names no lane or field, and offers a single repair button - no `Queue work` and no `Choose another field` button',
    );
    await expect(
      office.getByRole('button', { name: /^Queue work$/ }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A paused work order is labelled `paused`, never failed, and resumes after repair.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    const orders = page.getByText('Work orders').first();
    await expect(orders).toBeVisible();
    // The queue explains its own priority order ("Why this order?") but no
    // paused row exists in the opening.
    test.fail(
      true,
      'gap: the work-order desk has no paused entry with a `Why paused` line and no resume affordance - paused rows come only from carryover state',
    );
    await expect(page.getByText('Why paused', { exact: true }).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A missing condition or NAV reads `Not published`, never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/condition \d+%/).first()).toBeVisible();
    test.fail(
      true,
      'gap: a missing condition is omitted from the asset row instead of reading Not published, and no NAV line is on the lane surface at all',
    );
    await expect(
      office.getByText(/condition.*Not published|NAV.*Not published/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A test names the behaviour: a failed lane pauses a queued order and the repair resumes it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Infrastructure watch', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no failed lane or paused order exists in the opening, and no repair-to-resume transition is reported',
    );
    await expect(office.getByText(/order resumed after repair/i)).toBeVisible({
      timeout: 2_000,
    });
  });
});
