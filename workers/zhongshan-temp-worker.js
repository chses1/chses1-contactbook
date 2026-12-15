const DASHBOARD_URL = 'https://tyn-air.tydep.gov.tw/Dashboard/Dashboard.aspx?Id=4';
const DASHBOARD_DATA_URL = 'https://tyn-air.tydep.gov.tw/Controllers/GetDashboard.aspx/QryDashborad';
const CACHE_TTL_SECONDS = 600;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400'
};

function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders
    }
  });
}

function parseDashboard(payload) {
  const data = typeof payload?.d?.Data === 'string' ? JSON.parse(payload.d.Data) : payload?.d?.Data;
  const temperature = parseReading(data?.TempData?.Value);
  const pm = data?.RtPmData;
  const pm25 = parseReading(pm?.Value);
  const level = Number(pm?.Status);
  return {
    temperature: temperature !== null && temperature > 0 && temperature <= 60
      ? Math.round(temperature * 10) / 10 : null,
    observedAt: data?.TempData?.ObsTime || '',
    status: data?.TempData?.Status ?? null,
    // The school's real-time PM2.5 status is separate from the city AQI forecast.
    airQuality: pm25 !== null && pm25 >= 0 && Number.isInteger(level) && level >= 1 && level <= 6
      ? { pm25, level, observedAt: pm.ObsTime || '' } : null,
    source: 'Clean Air TaoYuan',
    sourceUrl: DASHBOARD_URL
  };
}

function parseReading(value) {
  const rawValue = String(value ?? '').trim();
  if (!/^-?\d+(?:\.\d+)?$/.test(rawValue)) return null;
  const reading = Number(rawValue);
  return Number.isFinite(reading) ? reading : null;
}

async function fetchDashboard() {
  const response = await fetch(DASHBOARD_DATA_URL, {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json; charset=utf-8',
      'Referer': DASHBOARD_URL
    },
    body: JSON.stringify({ school_id: '4' })
  });
  if (!response.ok) throw new Error(`upstream ${response.status}`);
  const result = parseDashboard(await response.json());
  if (result.temperature === null && !result.airQuality) throw new Error('school readings not found');
  return result;
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
    if (request.method !== 'GET') return jsonResponse({ error: 'method_not_allowed' }, 405);

    const url = new URL(request.url);
    if (!['/', '/zhongshan-temp'].includes(url.pathname)) {
      return jsonResponse({ error: 'not_found' }, 404);
    }

    const cache = caches.default;
    const cacheKey = new Request(new URL('/zhongshan-temp-cache-v2', request.url), { method: 'GET' });
    const cached = await cache.match(cacheKey);
    if (cached) return cached;

    try {
      const data = await fetchDashboard();
      const response = jsonResponse(data, 200, {
        'Cache-Control': `public, max-age=60, s-maxage=${CACHE_TTL_SECONDS}`
      });
      ctx.waitUntil(cache.put(cacheKey, response.clone()));
      return response;
    } catch (error) {
      return jsonResponse({
        temperature: null,
        airQuality: null,
        error: 'school_readings_unavailable',
        sourceUrl: DASHBOARD_URL
      }, 502, { 'Cache-Control': 'no-store' });
    }
  }
};
