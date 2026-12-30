/**
 * 时间线页数据源（纯内容）。
 * 页面展示与筛选规则由 src/config/timelineConfig.ts 控制。
 */
import type { TimelineItem } from "@/types/timelineConfig";

export const timelineData: TimelineItem[] = [
	{
		title: "主页焕新：搬进 Shirone",
		date: "2026.12",
		category: "milestone",
		subtitle: "wmrasw.github.io",
		description:
			"把 2023 年的旧主页备份归档，换成基于 Astro 的 Shirone，重新整理自己的小角落。",
		highlights: [
			"旧站完整保留在 backup/legacy-2023 分支和 legacy-2023 标签",
			"新站由 GitHub Actions 自动构建并部署到 GitHub Pages",
		],
		tags: ["Astro", "Shirone", "GitHub Pages"],
		links: [
			{
				label: "GitHub 仓库",
				url: "https://github.com/wmrasw/wmrasw.github.io",
				icon: "fa7-brands:github",
			},
		],
		icon: "material-symbols:rocket-launch-rounded",
		featured: true,
	},
	{
		title: "ExtraNCM 插件生态",
		date: "2026.12",
		category: "project",
		subtitle: "网易云音乐插件框架与兼容层",
		description:
			"围绕网易云音乐桌面端插件生态，写了 ExtraNCM、Open Orpheus 兼容层和插件市场索引。",
		highlights: [
			"ExtraNCM：插件框架、注入器与管理器",
			"ExtraNCM-OpenOrpheus：兼容 BetterNCM v1 与 ExtraNCM v2 插件",
			"ExtraNCM-plugins：官方插件集合与 Pages 市场索引",
		],
		tags: ["JavaScript", "WebView2", "CDP"],
		links: [
			{
				label: "ExtraNCM",
				url: "https://github.com/wmrasw/ExtraNCM",
				icon: "fa7-brands:github",
			},
			{
				label: "ExtraNCM-OpenOrpheus",
				url: "https://github.com/wmrasw/ExtraNCM-OpenOrpheus",
				icon: "fa7-brands:github",
			},
		],
		icon: "material-symbols:extension-outline-rounded",
	},
	{
		title: "LibreLions 与 JXGMDrcom",
		date: "2026.11",
		category: "project",
		subtitle: "键盘配置工具 / 校园网自动登录",
		description:
			"写了面向 MADLIONS NANO68 的离线 Windows 配置工具 LibreLions，以及 Dr.COM 校园网 ePortal 自动登录的 OpenWrt LuCI 插件 JXGMDrcom。",
		highlights: [
			"LibreLions：Python 编写的离线配置工具，不需要联网也能改键盘设置",
			"JXGMDrcom：给 OpenWrt / ImmortalWrt 用的 LuCI 插件",
		],
		tags: ["Python", "OpenWrt", "LuCI"],
		links: [
			{
				label: "LibreLions",
				url: "https://github.com/wmrasw/LibreLions",
				icon: "fa7-brands:github",
			},
			{
				label: "JXGMDrcom",
				url: "https://github.com/wmrasw/JXGMDrcom",
				icon: "fa7-brands:github",
			},
		],
		icon: "material-symbols:build-outline-rounded",
	},
	{
		title: "第一个个人主页上线",
		date: "2023.05",
		category: "milestone",
		subtitle: "初三 · wmrasw.github.io",
		description:
			"照着教程用 imsyy/home 搭了第一个个人主页，从此开始折腾自己的小站。",
		highlights: [
			"旧主页使用 imsyy/home 4.0.2，壁纸 + 时钟 + 网站列表",
			"旧站源码和历史已归档，随时可以回去翻",
		],
		tags: ["建站", "Vue", "旧站"],
		links: [
			{
				label: "旧站备份分支",
				url: "https://github.com/wmrasw/wmrasw.github.io/tree/backup/legacy-2023",
				icon: "fa7-brands:github",
			},
		],
		icon: "material-symbols:flag-rounded",
	},
];

/** 获取所有时间线数据列表 */
export function getTimelineList(): TimelineItem[] {
	return timelineData;
}
