import type { GithubContributionDay } from "@/data/github-contributions";

/**
 * GitHub 近 90 天贡献热力图的数据处理与按需刷新。
 *
 * 初始 HTML 由构建期快照直出；首页右栏的卡片首次进入视口时再请求公开贡献接口。
 * 接口失败时保留快照，不显示错误态；远端字段全部校验后通过 textContent 写入。
 */
export const GITHUB_CONTRIBUTIONS_WINDOW = 90;
const API_BASE = "https://github-contributions-api.jogruber.de/v4";
const REQUEST_TIMEOUT_MS = 8_000;
const CACHE_TTL_MS = 10 * 60_000;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const LOGIN_PATTERN = /^[A-Za-z0-9-]+$/;

export interface GithubContributionsSummary {
	total: number;
	activeDays: number;
	maxDay: number;
}

export type GithubContributionWeek = Array<GithubContributionDay | null>;

export interface GithubWeekdayMarker {
	/** 1 = Monday … 7 = Sunday */
	row: number;
	label: string;
}

type RawDay = {
	date: string;
	count: number;
	level: number | null;
};

type CacheEntry = {
	days: GithubContributionDay[];
	cachedAt: number;
};

const cache = new Map<string, CacheEntry>();
const observedCards = new WeakSet<HTMLElement>();

function asObject(value: unknown): Record<string, unknown> | null {
	return typeof value === "object" && value !== null && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: null;
}

function asCount(value: unknown): number | null {
	if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
		return null;
	}
	return Math.min(Math.trunc(value), Number.MAX_SAFE_INTEGER);
}

function asLevel(value: unknown): number | null {
	if (
		typeof value !== "number" ||
		!Number.isInteger(value) ||
		value < 0 ||
		value > 4
	) {
		return null;
	}
	return value;
}

function isValidDate(value: unknown): value is string {
	if (typeof value !== "string" || !DATE_PATTERN.test(value)) return false;
	const parsed = new Date(`${value}T00:00:00Z`);
	return (
		!Number.isNaN(parsed.getTime()) &&
		parsed.toISOString().slice(0, 10) === value
	);
}

function fallbackLevel(count: number, maxDay: number): number {
	if (count <= 0) return 0;
	if (maxDay <= 0) return 1;
	const ratio = count / maxDay;
	if (ratio >= 0.75) return 4;
	if (ratio >= 0.5) return 3;
	if (ratio >= 0.25) return 2;
	return 1;
}

/** Keep the most recent `limit` days in chronological order without mutating input. */
export function selectLastContributions(
	days: readonly GithubContributionDay[],
	limit: number = GITHUB_CONTRIBUTIONS_WINDOW,
): GithubContributionDay[] {
	return [...days].sort((a, b) => a.date.localeCompare(b.date)).slice(-limit);
}

export function summarizeContributions(
	days: readonly GithubContributionDay[],
): GithubContributionsSummary {
	let total = 0;
	let activeDays = 0;
	let maxDay = 0;
	for (const day of days) {
		total += day.count;
		if (day.count > 0) activeDays += 1;
		if (day.count > maxDay) maxDay = day.count;
	}
	return { total, activeDays, maxDay };
}

/**
 * Group days into Monday-first weeks. Leading/trailing slots are `null` so the
 * 7-row heatmap stays aligned regardless of which weekday the window starts on.
 */
export function buildContributionWeeks(
	days: readonly GithubContributionDay[],
): GithubContributionWeek[] {
	if (days.length === 0) return [];
	const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
	const first = new Date(`${sorted[0].date}T00:00:00Z`);
	const mondayOffset = (first.getUTCDay() + 6) % 7;
	const cells: Array<GithubContributionDay | null> = Array.from(
		{ length: mondayOffset },
		() => null,
	);
	cells.push(...sorted);
	while (cells.length % 7 !== 0) cells.push(null);

	const weeks: GithubContributionWeek[] = [];
	for (let index = 0; index < cells.length; index += 7) {
		weeks.push(cells.slice(index, index + 7));
	}
	return weeks;
}

/** Validate the public API payload and return the latest 90 usable days. */
export function parseGithubContributions(
	payload: unknown,
): GithubContributionDay[] | null {
	const root = asObject(payload);
	const list = root?.contributions;
	if (!Array.isArray(list)) return null;

	const byDate = new Map<string, RawDay>();
	for (const item of list) {
		const entry = asObject(item);
		if (!entry || !isValidDate(entry.date)) continue;
		const count = asCount(entry.count);
		if (count === null) continue;
		byDate.set(entry.date, {
			date: entry.date,
			count,
			level: asLevel(entry.level),
		});
	}
	if (byDate.size < GITHUB_CONTRIBUTIONS_WINDOW) return null;

	const sorted = [...byDate.values()]
		.sort((a, b) => a.date.localeCompare(b.date))
		.slice(-GITHUB_CONTRIBUTIONS_WINDOW);
	const maxDay = sorted.reduce((max, day) => Math.max(max, day.count), 0);

	return sorted.map((day) => ({
		date: day.date,
		count: day.count,
		level:
			day.count === 0
				? 0
				: Math.max(1, day.level ?? fallbackLevel(day.count, maxDay)),
	}));
}

export function getWeekdayMarkers(locale: string): GithubWeekdayMarker[] {
	try {
		const formatter = new Intl.DateTimeFormat(locale, {
			weekday: "narrow",
			timeZone: "UTC",
		});
		// 2024-01-01 is a Monday; rows 1, 3, 5 are Mon / Wed / Fri.
		return [1, 3, 5].map((row) => ({
			row,
			label: formatter.format(new Date(Date.UTC(2024, 0, row))),
		}));
	} catch {
		return [
			{ row: 1, label: "M" },
			{ row: 3, label: "W" },
			{ row: 5, label: "F" },
		];
	}
}

export function formatContributionsAria(
	template: string,
	summary: GithubContributionsSummary,
): string {
	return template
		.replace("{count}", String(summary.total))
		.replace("{active}", String(summary.activeDays))
		.replace("{max}", String(summary.maxDay));
}

export function formatContributionCellTitle(
	template: string,
	day: GithubContributionDay,
): string {
	return template
		.replace("{date}", day.date)
		.replace("{count}", String(day.count));
}

async function fetchContributionsPayload(url: string): Promise<unknown> {
	const controller = new AbortController();
	const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
	try {
		const response = await fetch(url, {
			signal: controller.signal,
			headers: { Accept: "application/json" },
			credentials: "omit",
			referrerPolicy: "no-referrer",
		});
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		return await response.json();
	} finally {
		window.clearTimeout(timer);
	}
}

async function fetchLatestContributions(
	login: string,
): Promise<GithubContributionDay[] | null> {
	try {
		const payload = await fetchContributionsPayload(
			`${API_BASE}/${encodeURIComponent(login)}?y=last`,
		);
		return parseGithubContributions(payload);
	} catch {
		return null;
	}
}

function applyContributions(
	card: HTMLElement,
	days: GithubContributionDay[],
): void {
	const summary = summarizeContributions(days);
	const total = card.querySelector<HTMLElement>("[data-github-total]");
	if (total) total.textContent = String(summary.total);
	const active = card.querySelector<HTMLElement>("[data-github-active]");
	if (active) active.textContent = String(summary.activeDays);

	const grid = card.querySelector<HTMLElement>("[data-github-grid]");
	if (grid) {
		const cellTemplate = card.dataset.githubCellTemplate ?? "{date} · {count}";
		const fragment = document.createDocumentFragment();
		for (const week of buildContributionWeeks(days)) {
			for (const day of week) {
				const cell = document.createElement("span");
				if (day) {
					cell.className = `gh-contrib__cell gh-contrib__cell--l${day.level}`;
					cell.title = formatContributionCellTitle(cellTemplate, day);
				} else {
					cell.className = "gh-contrib__cell gh-contrib__cell--empty";
				}
				fragment.append(cell);
			}
		}
		grid.replaceChildren(fragment);
	}

	const map = card.querySelector<HTMLElement>("[data-github-map]");
	const ariaTemplate = card.dataset.githubAriaTemplate;
	if (map && ariaTemplate) {
		map.setAttribute(
			"aria-label",
			formatContributionsAria(ariaTemplate, summary),
		);
	}
	card.dataset.githubState = "live";
}

function hydrateCard(card: HTMLElement, login: string): void {
	const state = card.dataset.githubState;
	if (state === "loading" || state === "live") return;

	const cached = cache.get(login);
	if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
		applyContributions(card, cached.days);
		return;
	}

	card.dataset.githubState = "loading";
	void (async () => {
		const days = await fetchLatestContributions(login);
		if (!days) {
			card.dataset.githubState = "fallback";
			if (import.meta.env.DEV) {
				console.warn(
					`GitHub contributions: live refresh unavailable for ${login}; keeping the snapshot.`,
				);
			}
			return;
		}
		cache.set(login, { days, cachedAt: Date.now() });
		applyContributions(card, days);
	})();
}

/** Hydrate each contribution card once it enters the viewport (SSR stays usable). */
export function bindGithubContributions(root: ParentNode = document): void {
	const cards = [
		...(root instanceof HTMLElement &&
		root.matches("[data-github-contributions]")
			? [root]
			: []),
		...root.querySelectorAll<HTMLElement>("[data-github-contributions]"),
	];

	for (const card of cards) {
		if (observedCards.has(card)) continue;
		const login = card.dataset.githubLogin?.trim() ?? "";
		if (!LOGIN_PATTERN.test(login)) continue;
		observedCards.add(card);

		if (typeof IntersectionObserver === "undefined") {
			hydrateCard(card, login);
			continue;
		}

		const observer = new IntersectionObserver((entries) => {
			if (!entries.some((entry) => entry.isIntersecting)) return;
			observer.disconnect();
			hydrateCard(card, login);
		});
		observer.observe(card);
	}
}
