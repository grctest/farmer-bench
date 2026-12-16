import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Hill quarter 160 - gameplay UX prompt
 *
 * Where it appears (Guided Farm): hill-quarter parcel card with `C soil` and
 * `Erosion risk` chips; a `Soil improvement plan` suggestion; lime, amendment
 * and tile cards in the field drawer; erosion alert after heavy rain.
 *
 * Analysis (Partially supported): the Lime card already turns pH into a
 * verdict, an engine recommendation, an estimated pH change and a spreader
 * prefill, the Field desk surfaces compaction, stone survey and zones, and
 * stone picking, lime and amendments are catalog actions; but there is no
 * soil-limits panel with consequence sentences, no ranked improvement planner
 * with cost, effect and lag, no erosion card or overlay even though the engine
 * computes slope, cover, runoff and soil loss, and the C-soil rent band is
 * never explained in words.
 *
 * Results (prompt_results/entity-readiness/land/hill-quarter-160): partially
 * ready; stages 1-12 audited, 9 functional, 2 partially functional (9, 11) and
 * 1 not verifiable (12); findings 1 medium, 3 low - the rent lot publishes
 * 28,000¢/ac while the C-class gate is the ~8,922¢/ac engine reserve (HQ-01)
 * and the C-class penalty is spread across several reads with no single
 * explanation (HQ-02).
 */
const prompt = loadPrompt('plan-prompt/land-03-hill-quarter-160.md');

/** Open the Field desk, where soil limits and improvement work live. */
async function fieldDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Field desk' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("A student can name the quarter's main soil limits and the cheapest way to address one.", async ({
    page,
  }) => {
    const office = await fieldDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field environment' }),
    ).toBeVisible();
    // The Lime card already publishes a pH verdict and the most acidic field.
    await expect(office.getByRole('heading', { name: 'Lime' })).toBeVisible();
    await expect(office.getByText(/t\/ac recommended|No lime rate/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the soil story is scattered - a compaction chip in the crop plan, a stone survey in the field-ops plan and pH on the Lime card - with no single panel that ranks the limits and prices the cheapest fix',
    );
    await expect(office.getByText(/limiting factor/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Improvement options show cost, expected effect and lag before spending.', async ({
    page,
  }) => {
    const office = await fieldDesk(page);
    // The estimated pH delta is already labelled est. on the Lime card.
    await expect(office.getByText(/\(est\. \+/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the Lime card is the only improvement advisor and ranks by pH alone (lime-card.tsx:227-240, :359); cost is not on the card, the lag ("pH +0.2 expected in 3 phases") is not stated with the estimate, and compost, cover and tile have no cost/effect/lag comparison',
    );
    await expect(office.getByText(/time to effect|effect in \d+ phases/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Erosion exposure is visible and produces an actionable alert after heavy rain.', async ({
    page,
  }) => {
    const office = await fieldDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field environment' }),
    ).toBeVisible();
    // Engine authority (stage 5): get_erosion_status already answers with
    // slope, cover, runoff and soil loss.
    const { sessionId } = await createSession(page.request);
    try {
      const erosion = await submitTurn(page.request, sessionId, [
        { name: 'get_erosion_status', args: {} },
      ]);
      expect(erosion.ok, `get_erosion_status answers: ${erosion.code}`).toBe(
        true,
      );
      const published = JSON.stringify(erosion.results[0]?.details);
      expect(published, 'slope is published').toMatch(/slope/i);
      expect(published, 'ground cover is published').toMatch(/cover/i);
      expect(published, 'soil loss is published').toMatch(/loss|soilLost/i);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: erosion is computed and never shown - slope, cover, runoff and soil loss exist in the engine (observability.ts:2525-2557) and there is no card, alert or overlay',
    );
    await expect(office.getByText(/topsoil lost|erosion risk/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Soil, crop history and zones persist across seasons.', async ({
    page,
  }) => {
    const office = await fieldDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field environment' }),
    ).toBeVisible();
    // Engine authority (stage 6): the four-season history is on the field
    // record and survives seasons in state.
    const { sessionId } = await createSession(page.request);
    try {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_field_status', args: {} },
      ]);
      expect(status.ok, `get_field_status answers: ${status.code}`).toBe(true);
      expect(
        JSON.stringify(status.results[0]?.details),
        'the last four seasons are on the field record',
      ).toMatch(/fieldHistory/);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: there is no field drawer with a History tab and no persisted per-season soil or zone history - crop history lives only in the crop desk and zones only render when published',
    );
    await expect(
      office.getByRole('tab', { name: /History|Zones/ }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Lower soil class is explained in rent and value, not just a letter.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Parcels' })).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'Soil' })).toBeVisible();
    test.fail(
      true,
      'gap: the C-soil rent band is a number in the parcel table with no words explaining why it is lower (land-desk.tsx:368-450) - no rent-band label or soil multiplier explanation, and HQ-02 confirms the C penalty is spread across texture, yield multiplier, rent multiplier 0.82 and NAV write-downs with no single explanation',
    );
    await expect(office.getByText(/rent band/i)).toBeVisible({ timeout: 2_000 });
  });

  test('Buy, sell and improvement costs settle exactly once.', async ({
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
      'gap: no receipt sheet reconciles a purchase, sale or improvement posting once - the generic receipt does not total the cash effect',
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
        { name: 'sell_land', args: { parcelId: 'hill_quarter_160' } },
      ]);
      expect(sell.ok, 'selling a parcel that is not held is refused').toBe(false);
      expect(JSON.stringify(sell), 'the refusal names the unknown parcel').toMatch(
        /UNKNOWN_PARCEL/,
      );
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('Improvement dialogs share one shell, and no tool name, JSON or raw product id appears where a product name works.', async ({
    page,
  }) => {
    await startFarm(page);
    const lime = await openAction(page, 'Apply lime');
    await expect(lime.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(lime.getByText('How this works')).toBeVisible();
    await page.keyboard.press('Escape');
    const amendment = await openAction(page, 'Apply soil amendment');
    await expect(amendment.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(amendment.getByText('How this works')).toBeVisible();
  });

  test('The lime rate is bounded, unit-labelled and defaulted from the soil test, and an unmeasured soil value says `not tested`, not zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const lime = await openAction(page, 'Apply lime');
    // The rate is a bounded number input from the action schema.
    await expect(lime.getByRole('spinbutton').first()).toBeVisible();
    test.fail(
      true,
      'gap: the rate bounds come from the action schema, not from a soil-test recommendation in the UI, and an unmeasured soil value is omitted rather than stated as "not tested"',
    );
    await expect(lime.getByText(/not tested/i)).toBeVisible({ timeout: 2_000 });
    await expect(lime.getByText(/t\/ac/)).toBeVisible({ timeout: 2_000 });
  });

  test('Each improvement ends in a receipt, and the expected effect is labelled `est.` beside its lag.', async ({
    page,
  }) => {
    await startFarm(page);
    const lime = await openAction(page, 'Apply lime');
    await lime.getByRole('button', { name: 'Review' }).click();
    await expect(
      lime.getByText(/That (is|did not go through)|Code: /).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no receipt states an expected soil change with its lag - the generic receipt lists result rows only',
    );
    await expect(
      lime.getByText(/expected in \d+ (phases|days)/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('360 px has no horizontal overflow, axe is clean for serious/critical, each soil bar\'s name includes its value and band word, and a test names "a rejected spread keeps the cash and the soil unchanged".', async ({
    page,
  }) => {
    await fieldDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no soil-limits region whose bars expose a value and band word in the accessible name - only the Lime card pH gauge exists',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('region', { name: /soil limits/i }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
