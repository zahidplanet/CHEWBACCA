import { expect, test } from "@playwright/test";

test.describe("demo mode (deterministic, no hardware, no network)", () => {
  test("simulated howl streams a bubble, correction persists to vocabulary", async ({
    page,
  }) => {
    await page.goto("/?demo=1&mock=1");

    await expect(page.getByTestId("status-bar")).toContainText("demo");
    await expect(page.getByTestId("demo-controls")).toBeVisible();

    // one simulated howl → exactly one dog bubble with streamed text
    await page.getByTestId("simulate-howl").click();
    const bubble = page.getByTestId("chat-bubble").first();
    await expect(bubble).toBeVisible();
    await expect(bubble).toContainText(/\w+/, { timeout: 10_000 });
    await expect(bubble).toContainText("HOWL");

    // wait for the stream to finish (correct button only renders after)
    const correct = page.getByTestId("correct-button");
    await expect(correct).toBeVisible({ timeout: 10_000 });

    // teach a correction
    await correct.click();
    await page
      .getByTestId("correction-text")
      .fill("The mail truck is here and I must announce it.");
    await page.getByTestId("correction-note").fill("mail truck = mortal enemy");
    await page.getByTestId("correction-save").click();

    await expect(page.getByTestId("taught-badge")).toBeVisible();
    // ProfileCard renders twice (desktop + mobile slots) — check the first
    await expect(page.getByTestId("vocab-count").first()).toHaveText("1");

    // vocabulary is persisted in localStorage under the versioned key
    const stored = await page.evaluate(() =>
      window.localStorage.getItem("chewbacca:v1:vocabulary")
    );
    expect(stored).toContain("mail truck is here");

    // and survives a reload (messages + vocabulary + taught badge)
    await page.reload();
    await expect(page.getByTestId("chat-bubble").first()).toContainText(/\w+/);
    await expect(page.getByTestId("taught-badge")).toBeVisible();
    await expect(page.getByTestId("vocab-count").first()).toHaveText("1");
  });

  test("personality notes persist to the profile", async ({ page }) => {
    await page.goto("/?demo=1&mock=1");
    const input = page.getByTestId("personality-input").first();
    await input.fill("She howls at every siren like it owes her money.");
    await page.getByTestId("personality-add").first().click();
    await page.reload();
    await expect(
      page.locator("text=She howls at every siren").first()
    ).toBeVisible();
  });
});

test.describe("real pipeline (fake devices, best-effort)", () => {
  test("start listening reaches the listening state with the live edge", async ({
    page,
  }) => {
    await page.goto("/");

    // The YAMNet model must be reachable (self-hosted via `npm run fetch-models`,
    // or the CDN). In sandboxes that block both, skip rather than false-fail.
    const modelReachable = await page.evaluate(async () => {
      const probes = [
        "/models/yamnet/model.json",
        "https://tfhub.dev/google/tfjs-model/yamnet/tfjs/1/model.json?tfjs-format=file",
      ];
      for (const url of probes) {
        try {
          const res = await fetch(url, { method: "GET" });
          if (res.ok) return true;
        } catch {
          /* unreachable */
        }
      }
      return false;
    });
    test.skip(!modelReachable, "YAMNet model unreachable in this environment");

    await page.getByTestId("start-listening").click();

    // fake mic tone won't classify as a dog, so no detection is asserted —
    // this verifies mic permission + worklet + model load + the live UI state.
    await expect(page.getByTestId("audio-status")).toHaveText("listening", {
      timeout: 45_000,
    });
    await expect(page.getByTestId("mic-meter")).toHaveClass(/fx-live-edge/);
  });
});
