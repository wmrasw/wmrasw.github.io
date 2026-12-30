import type { DeviceItem } from "@/types/devicesConfig";

/** 暂时关闭设备页，等整理好桌面和设备清单再填。 */
export const devicesData: DeviceItem[] = [];

export function getDevicesList(): DeviceItem[] {
	return devicesData;
}
