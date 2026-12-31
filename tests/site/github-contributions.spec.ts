import { expect, type Page, test } from "@playwright/test";
import {
	LIVE_CONTRIBUTIONS_SUMMARY,
	liveGithubPayload,
	mockGithubContributions,
} from "../fixtures/github-contributions";
import { mockMetingPlaylist } from "../fixtures/meting-playlist";

const WIDGET = 'widget-layout[data-id="github-contributions"]';
const CARD = "[data-github-contributions]";
const API_URL = "https://github-contributions-api.jogruber.de/**";

async function mockHomepageDependencies(page: Page): Promise<void> {
	await mockMetingPlaylist(page);
	for (const pattern of [
		"https://bili-info-card.vercel.app/**",
		"https://bili-proxy.vercel.app/**",
	]) {
		await page.route(pattern, (route) =>
			route.fulfill({
				status: 200,
				headers: {
					"access-control-allow-origin": "*",
					"content-type": "application/json",
				},
				body: "{}",
			}),
		);
	}
}

test.describe("GitHub contributions widget", () => {
	test("refreshes the SSR snapshot when the right sidebar widget enters the viewport", async ({
		page,
	}) => {
		await mockHomepageDependencies(page);
		await mockGithubContributions(page, liveGithubPayload());
		let requests = 0;
		page.on("request", (request) => {
			if (request.url().includes("github-contributions-api.jogruber.de")) {
				requests += 1;
			}
		});

		await page.goto("/");
		const widget = page.locator(WIDGET);
		const card = page.locator(CARD);
		await expect(widget).toBeVisible();
		await expect(page.locator("#sidebar-secondary")).toContainText(
			"GitHub 贡献",
		);
		await expect(page.locator("#sidebar")).not.toContainText("GitHub 贡献");
		await expect(widget.locator(".widget-layout__header")).toContainText(
			"GitHub 贡献",
		);
		await expect(card).toHaveAttribute("data-github-state", "idle");
		await expect(card.locator("[data-github-total]")).toHaveText("997");
		await expect(card.locator("[data-github-active]")).toHaveText("33");
		await expect(
			card.locator("[data-github-grid] .gh-contrib__cell"),
		).toHaveCount(98);
		expect(requests).toBe(0);

		await widget.scrollIntoViewIfNeeded();
		await expect(card).toHaveAttribute("data-github-state", "live");
		await expect(card.locator("[data-github-total]")).toHaveText(
			String(LIVE_CONTRIBUTIONS_SUMMARY.total),
		);
		await expect(card.locator("[data-github-active]")).toHaveText(
			String(LIVE_CONTRIBUTIONS_SUMMARY.activeDays),
		);
		await expect(card.locator("[data-github-map]")).toHaveAttribute(
			"aria-label",
			new RegExp(
				`${LIVE_CONTRIBUTIONS_SUMMARY.total} 次贡献，${LIVE_CONTRIBUTIONS_SUMMARY.activeDays} 天活跃，单日最高 ${LIVE_CONTRIBUTIONS_SUMMARY.maxDay} 次`,
			),
		);
		await expect(card.locator(".gh-contrib__cell--l3")).toHaveCount(1);
		await expect(card.locator(".gh-contrib__cell--l3")).toHaveAttribute(
			"title",
			"2026-12-31 · 7 次贡献",
		);
		await expect(widget.locator(".widget-index-link a")).toHaveAttribute(
			"href",
			"https://github.com/wmrasw",
		);
		expect(requests).toBe(1);
	});

	test("is available on inner pages and stays live across Swup navigation", async ({
		page,
	}) => {
		await mockHomepageDependencies(page);
		await mockGithubContributions(page, liveGithubPayload());
		let requests = 0;
		page.on("request", (request) => {
			if (request.url().includes("github-contributions-api.jogruber.de")) {
				requests += 1;
			}
		});

		await page.goto("/projects/");
		const widget = page.locator(WIDGET);
		const card = page.locator(CARD);
		await expect(widget).toBeVisible();
		await expect(page.locator("#sidebar-secondary")).toContainText(
			"GitHub 贡献",
		);
		await widget.scrollIntoViewIfNeeded();
		await expect(card).toHaveAttribute("data-github-state", "live");
		await expect(card.locator("[data-github-total]")).toHaveText("52");
		await expect(card.locator("[data-github-active]")).toHaveText("10");
		expect(requests).toBe(1);

		await page.locator('a[data-nav-key="home"]').first().click();
		await expect(page.locator("#swup-container")).toHaveAttribute(
			"data-current-page",
			"home",
		);
		await expect(widget).toBeVisible();
		await expect(page.locator("#sidebar-secondary")).toContainText(
			"GitHub 贡献",
		);
		await expect(card).toHaveAttribute("data-github-state", "live");
		await expect(card.locator("[data-github-total]")).toHaveText("52");
		await expect(card.locator("[data-github-active]")).toHaveText("10");
		expect(requests).toBe(1);
	});

	test("keeps the snapshot when the contributions API fails", async ({
		page,
	}) => {
		await mockHomepageDependencies(page);
		const errors: string[] = [];
		page.on("pageerror", (error) => errors.push(String(error)));
		page.on("console", (message) => {
			if (
				message.type() === "error" &&
				!message.text().includes("Failed to load resource")
			) {
				errors.push(message.text());
			}
		});
		await page.route(API_URL, (route) =>
			route.fulfill({
				status: 503,
				headers: { "access-control-allow-origin": "*" },
				body: "{}",
			}),
		);

		await page.goto("/");
		const widget = page.locator(WIDGET);
		const card = page.locator(CARD);
		await widget.scrollIntoViewIfNeeded();
		await expect(card).toHaveAttribute("data-github-state", "fallback");
		await expect(card.locator("[data-github-total]")).toHaveText("997");
		await expect(card.locator("[data-github-active]")).toHaveText("33");
		await expect(
			card.locator("[data-github-grid] .gh-contrib__cell"),
		).toHaveCount(98);
		await expect(card.locator("[data-github-map]")).toHaveAttribute(
			"aria-label",
			/997 次贡献，33 天活跃，单日最高 80 次/,
		);
		expect(errors).toEqual([]);
	});
});

test.describe("GitHub contributions widget without JavaScript", () => {
	test.use({ javaScriptEnabled: false });

	test("renders the complete snapshot in the right sidebar", async ({
		page,
	}) => {
		await page.goto("/");
		const widget = page.locator(WIDGET);
		const card = page.locator(CARD);
		await expect(widget).toBeVisible();
		await expect(card).toHaveAttribute("data-github-state", "idle");
		await expect(card.locator("[data-github-total]")).toHaveText("997");
		await expect(card.locator("[data-github-active]")).toHaveText("33");
		await expect(
			card.locator("[data-github-grid] .gh-contrib__cell"),
		).toHaveCount(98);
		await expect(card.locator("[data-github-map]")).toHaveAttribute(
			"aria-label",
			/997 次贡献，33 天活跃，单日最高 80 次/,
		);
	});
});
