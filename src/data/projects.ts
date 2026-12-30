/**
 * 项目页数据源（纯内容）。
 * 页面展示与筛选规则由 src/config/projectsConfig.ts 控制。
 */
import type { ProjectItem } from "@/types/projectsConfig";

export const projectsData: ProjectItem[] = [
	{
		key: "extrancm",
		title: "ExtraNCM",
		summary:
			"ExtraNCM —— 面向网易云音乐的插件框架、注入器与管理器，为桌面端插件提供一个可扩展的运行环境。",
		category: "desktop",
		phase: "building",
		technologies: ["JavaScript", "WebView2", "CDP", "Windows"],
		icon: "material-symbols:extension-outline-rounded",
		featured: true,
		repository: "https://github.com/wmrasw/ExtraNCM",
		year: "2026",
	},
	{
		key: "extrancm-open-orpheus",
		title: "ExtraNCM-OpenOrpheus",
		summary:
			"ExtraNCM 的 Open Orpheus 兼容层，兼容 BetterNCM v1 与 ExtraNCM v2 插件。",
		category: "desktop",
		phase: "building",
		technologies: ["JavaScript", "Electron", "Open Orpheus", "BetterNCM"],
		icon: "material-symbols:layers-outline-rounded",
		featured: true,
		repository: "https://github.com/wmrasw/ExtraNCM-OpenOrpheus",
		year: "2026",
	},
	{
		key: "extrancm-plugins",
		title: "ExtraNCM-plugins",
		summary: "ExtraNCM 官方插件集合与 Pages 插件市场索引。",
		category: "desktop",
		phase: "building",
		technologies: ["JavaScript", "Marketplace", "GitHub Pages"],
		icon: "material-symbols:storefront-outline-rounded",
		repository: "https://github.com/wmrasw/ExtraNCM-plugins",
		year: "2026",
	},
	{
		key: "librelions",
		title: "LibreLions",
		summary:
			"面向 MADLIONS NANO68 键盘的非官方、离线 Windows 配置工具。",
		category: "tool",
		phase: "shipped",
		technologies: ["Python", "Windows"],
		icon: "material-symbols:keyboard-outline-rounded",
		featured: true,
		repository: "https://github.com/wmrasw/LibreLions",
		year: "2026",
	},
	{
		key: "drcom",
		title: "JXGMDrcom",
		summary:
			"Dr.COM 校园网 ePortal 自动登录 LuCI 插件，适用于 OpenWrt / ImmortalWrt。",
		category: "network",
		phase: "shipped",
		technologies: ["JavaScript", "OpenWrt", "LuCI", "Dr.COM"],
		icon: "material-symbols:router-outline-rounded",
		repository: "https://github.com/wmrasw/JXGMDrcom",
		year: "2026",
	},
];

/** 获取所有项目数据列表 */
export function getProjectsList(): ProjectItem[] {
	return projectsData;
}
