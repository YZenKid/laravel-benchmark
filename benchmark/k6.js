// Identical load profile for all three Laravel stacks.
// Usage: TARGET=http://127.0.0.1:9101 FRAMEWORK=php VUS=12 DURATION=12s \
//   k6 run --summary-export=results/php-run1.json k6.js
import http from 'k6/http';
import { check } from 'k6';

const TARGET = __ENV.TARGET || 'http://127.0.0.1:9101';
const PATHNAME = __ENV.PATHNAME || '/benchmark';
const FRAMEWORK = __ENV.FRAMEWORK || 'unknown';

export const options = {
  vus: Number(__ENV.VUS || 12),
  duration: __ENV.DURATION || '12s',
  thresholds: {
    http_req_failed: ['rate<0.01'],
  },
  summaryTrendStats: ['avg', 'min', 'med', 'p(90)', 'p(95)', 'max'],
  tags: { framework: FRAMEWORK },
};

export default function () {
  const res = http.get(`${TARGET}${PATHNAME}`, {
    tags: { framework: FRAMEWORK },
  });
  check(res, {
    'status is 200': (r) => r.status === 200,
    'body is json': (r) => (r.headers['Content-Type'] || '').includes('application/json'),
  });
}
