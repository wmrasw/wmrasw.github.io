import type { CompassConfig } from "../types/compassConfig.ts";
import { withUserConfig } from "../utils/config-overlay.ts";

export const compassConfig: CompassConfig = withUserConfig("compass", {
	enable: false,
	title: "罗盘",
	description: "平时常去的地方和常用站点",
});
