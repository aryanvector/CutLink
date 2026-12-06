import UAParser from 'ua-parser-js';
import type { DeviceCategory } from '../models/ClickEvent';

export interface ParsedUserAgent {
  browser: string;
  os: string;
  device: DeviceCategory;
}

const BOT_PATTERN = /bot|crawler|spider|slurp|curl|wget|python-requests|postman/i;

export function parseUserAgent(userAgentString: string): ParsedUserAgent {
  if (!userAgentString) {
    return { browser: 'Unknown', os: 'Unknown', device: 'other' };
  }

  if (BOT_PATTERN.test(userAgentString)) {
    return { browser: 'Bot', os: 'Unknown', device: 'bot' };
  }

  const parser = new UAParser(userAgentString);
  const browserName = parser.getBrowser().name || 'Unknown';
  const osName = parser.getOS().name || 'Unknown';
  const rawDeviceType = parser.getDevice().type;

  let device: DeviceCategory = 'desktop';
  if (rawDeviceType === 'mobile') {
    device = 'mobile';
  } else if (rawDeviceType === 'tablet') {
    device = 'tablet';
  } else if (rawDeviceType) {
    device = 'other';
  }

  return {
    browser: browserName,
    os: osName,
    device,
  };
}

export function extractReferrerHost(rawReferrer?: string): string {
  if (!rawReferrer) {
    return 'Direct';
  }

  try {
    const parsed = new URL(rawReferrer);
    return parsed.hostname || 'Direct';
  } catch {
    return 'Direct';
  }
}

