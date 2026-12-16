import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Irrigated 120 - gameplay UX prompt
 *
 * Where it appears (Guided Farm): irrigated parcel card with `A+ soil` and
 * `Pivot` chips; `Irrigation` card in the field drawer; `Winterize pivot` alert
 * with a countdown; burst-pipe event in the Inbox; water-right status card.
 *
 * Analysis (Partially supported): the Water desk already carries water rights
 * with status and renewal, an irrigation pass wizard that previews depth,
 * acres, estimated litres/energy/cost, engine gates, curtailment, drought and a
 * settled receipt, plus pivot uniformity and a frost-watch card with the
 * day-280 winterisation deadline and a burst estimate; but the parcel's A+
 * identity and pivot feature are not on the map, `winterise_irrigation` is not
 * a player action, there is no stage strip with recommended depths, and the
 * water-right status does not gate the `Irrigate` verb as a card.
 *
 * Results (prompt_results/entity-readiness/land/irrigated-120): partially
 * ready; stages 1-12 audited, 8 functional, 3 partially functional (2, 8, 9)
 * and 1 not verifiable (12); findings 1 high, 1 medium, 3 low - acquired pivot
 * fields lose `irrigation_pivot` from the field record (IR-01) and the rent lot
 * publishes 28,000¢/ac against a ~24,371¢/ac engine reserve (IR-02).
 */
const prompt = loadPrompt('plan-prompt/land-04-irrigated-120.md');

/** Open the Water & Energy desk, where rights, irrigation and frost live. */
async function waterDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Water & Energy');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Water desk' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain why A+ irrigated ground costs more than dry-land parcels.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Parcels' })).toBeVisible();
    // Soil class and the rent it commands are published as table columns.
    await expect(office.getByRole('columnheader', { name: 'Soil' })).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Rent / acre' }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: the premium identity is invisible where the player stands - no A+ chip, no pivot feature and no water-right status on a parcel card or the map (land-desk.tsx:368-450, farm-board.tsx:481-523)",
    );
    await expect(
      office.getByText(/irrigation premium|why .*premium/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The water right, its status and the next step are visible before irrigation.', async ({
    page,
  }) => {
    const office = await waterDesk(page);
    await expect(office.getByText('Water rights', { exact: true })).toBeVisible();
    // Remaining allocation is published against each right.
    await expect(office.getByText(/ML left|remaining unknown/).first()).toBeVisible();
    test.fail(
      true,
      "gap: the water-right status lives on one card while the Irrigate verb is a separate generic form (action-catalog.ts:250-254); the right's status does not gate Irrigate as a card and the gate is only explained after the wizard opens (irrigation-pass-wizard.tsx:369-383)",
    );
    await expect(
      office.getByText(/Active|Pending|Needs renewal/).first(),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Irrigation choices are tied to growth stage, moisture and weather, with water use shown.', async ({
    page,
  }) => {
    const office = await waterDesk(page);
    // The irrigation planner publishes stage, soil water and stress per field.
    await expect(
      office.getByText('Irrigation planner', { exact: true }),
    ).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Stage' }),
    ).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Soil water' }),
    ).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Stress' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no stage picker with a recommended depth per stage and no water-used line beside the planner - stage weights and moisture are read-only rows',
    );
    await expect(office.getByText(/water use/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The winterisation deadline is visible and missing it has a real consequence.', async ({
    page,
  }) => {
    const office = await waterDesk(page);
    // The frost card already states the engine deadline.
    await expect(
      office.getByText('Frost watch & winterisation', { exact: true }),
    ).toBeVisible();
    await expect(office.getByText(/Winterise by day \d+/)).toBeVisible();
    // Engine authority (stages 1 and 8): the winterisation tool exists in the
    // registry (and the pivot feature is what grants the water right), even
    // though the catalog exposes no verb.
    const { sessionId } = await createSession(page.request);
    try {
      const context = await turnContext(page.request, sessionId);
      const names = (context.tools ?? []).map((tool) => tool.name);
      expect(
        names.some((name) => /winteri[sz]e/.test(name)),
        'the winterisation tool exists in the registry',
      ).toBe(true);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: winterise_irrigation is a hidden registry tool - the deadline counts down on the frost card with no player verb to act on it (water-desk.tsx:1157-1206); IR-01 means an acquired pivot field can also be treated as dryland at winterisation',
    );
    await expect(
      office.getByRole('button', { name: /Winteri[sz]e/ }).first(),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A burst pipe is an actionable repair, not a silent loss.', async ({
    page,
  }) => {
    const office = await waterDesk(page);
    await expect(
      office.getByText('Frost watch & winterisation', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the burst warning and estimate exist, but repair is only wired to whatever action matches burst|repair (water-desk.tsx:530-533) and no Inbox event names the acres and cost with a Repair verb',
    );
    await expect(
      office.getByRole('button', { name: /repair/i }).first(),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Purchase, sale and water costs settle exactly once.', async ({
    page,
  }) => {
    await startFarm(page);
    const buy = await openAction(page, 'Buy a parcel');
    await buy.getByRole('button', { name: 'Review' }).click();
    // The review step answers with a receipt or a refusal in words.
    await expect(
      buy.getByText(/That (is|did not go through)|Code: /).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no receipt reconciles a purchase, sale or water charge once - the generic receipt does not total the cash effect, and IR-02 shows the rent lot at 28,000¢/ac against a ~24,371¢/ac engine reserve',
    );
    await expect(buy.getByText(/settled once|posts? once/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Rejections are specific and non-destructive.', async ({ page }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const result = await submitTurn(request, sessionId, [
        { name: 'end_phase', args: {} },
        { name: 'not_a_real_tool', args: {} },
      ]);
      expect(result.ok, 'a batch with one bad call is refused').toBe(false);
      const rejected = result.results.at(-1);
      expect(rejected?.ok).toBe(false);
      expect(rejected?.code, 'the refusal names a specific code').toBeTruthy();
      expect(
        result.results.some((entry) => entry.rolledBack === true),
        'the earlier call is rolled back, not applied',
      ).toBe(true);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused batch moves no cash',
      ).toBe(before.context?.finance?.cashCents ?? 0);
      expect(
        after.context?.session.phase,
        'the phase did not advance on a refused batch',
      ).toBe(before.context?.session.phase);
      // Engine authority (stage 11): a parcel that is not held cannot be sold,
      // and the refusal is specific and non-destructive.
      const sell = await submitTurn(request, sessionId, [
        { name: 'sell_land', args: { parcelId: 'irrigated_120' } },
      ]);
      expect(sell.ok, 'selling a parcel that is not held is refused').toBe(false);
      expect(JSON.stringify(sell), 'the refusal names the unknown parcel').toMatch(
        /UNKNOWN_PARCEL/,
      );
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('The irrigation and parcel dialogs share one shell, and no water-right id, stage code or tool name appears on a player surface.', async ({
    page,
  }) => {
    await startFarm(page);
    const irrigate = await openAction(page, 'Irrigate a field');
    await expect(irrigate.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(irrigate.getByText('How this works')).toBeVisible();
    await page.keyboard.press('Escape');
    const parcel = await openAction(page, 'Buy a parcel');
    await expect(parcel.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(parcel.getByText('How this works')).toBeVisible();
    await page.keyboard.press('Escape');
    const office = await waterDesk(page);
    test.fail(
      true,
      'gap: the water-right id (WR-...) is printed in mono, the stage appears as an engine code and the irrigation form is the generic tool form - none of these is a player-facing name',
    );
    await expect(office.getByText(/WR-/)).toHaveCount(0);
  });

  test("Depth is bounded, unit-labelled and defaulted to the stage recommendation, and water used is shown against the right's allowance.", async ({
    page,
  }) => {
    await startFarm(page);
    const irrigate = await openAction(page, 'Irrigate a field');
    // Depth is a bounded number field from the action schema.
    await expect(irrigate.getByRole('spinbutton').first()).toBeVisible();
    test.fail(
      true,
      "gap: the depth field is not tied to a stage recommendation and no water-used-against-allowance line exists in the form",
    );
    await expect(irrigate.getByText(/allowance/i)).toBeVisible({
      timeout: 2_000,
    });
    await expect(irrigate.getByText(/\bmm\b/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('An irrigation run ends in a receipt with water used and stress before -> after; the freeze date is labelled fixed or forecast.', async ({
    page,
  }) => {
    await startFarm(page);
    const irrigate = await openAction(page, 'Irrigate a field');
    await irrigate.getByRole('button', { name: 'Review' }).click();
    await expect(
      irrigate.getByText(/That (is|did not go through)|Code: /).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the generic receipt has no stress before -> after line, and the freeze date is not labelled fixed or forecast anywhere in the form',
    );
    await expect(
      irrigate.getByText(/freeze.*(fixed|forecast)/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('360 px has no horizontal overflow with the stage strip as a list, axe is clean for serious/critical, and a test names "irrigation is unavailable while the water right is pending".', async ({
    page,
  }) => {
    await waterDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no stage strip rendered as a labelled list, and the named pending-water-right scenario has no surface or test',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('list', { name: /stage/i }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
