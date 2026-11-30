import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const require = createRequire(import.meta.url);
const directory = mkdtempSync(join(tmpdir(), 'sanmou-font-build-'));
const mockFile = join(directory, 'google-font-responses.cjs');

// This valid Google Fonts response shape reproduces the Next.js 16.2.4
// Turbopack query-parser failure. The build must succeed without fetching it.
// Upstream reproduction: https://github.com/vercel/next.js/issues/99114
const css = family =>
    "@font-face { font-family: '" + family + "'; font-style: normal; font-weight: 100 900; font-display: swap; src: url(https://fonts.gstatic.com/l/font?kit=repro&skey=font-repro&v=v1) format('woff2'); }";
const responses = {
    'https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@400;700;900&display=swap': css('Noto Serif TC'),
    'https://fonts.googleapis.com/css2?family=Inter:wght@100..900&display=swap': css('Inter'),
};

try {
    writeFileSync(mockFile, 'module.exports = ' + JSON.stringify(responses) + ';\n');
    const result = spawnSync(process.execPath, [require.resolve('next/dist/bin/next'), 'build'], {
        cwd: new URL('..', import.meta.url),
        env: { ...process.env, NEXT_FONT_GOOGLE_MOCKED_RESPONSES: mockFile },
        stdio: 'inherit',
    });
    if (result.error) throw result.error;
    process.exitCode = result.status ?? 1;
} finally {
    unlinkSync(mockFile);
    rmdirSync(directory);
}
