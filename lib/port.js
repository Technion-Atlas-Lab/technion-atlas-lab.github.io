// The port a test run serves its build on. Each run asks the system for a free
// port, so sessions that run the tests at once never take each other's; a
// fixed port failed the second run with "already used". Used by
// playwright.config.js and playwright.site.config.js.
import net from 'node:net';

// The port named by the environment variable `name`, or a free one, which is
// then written there: Playwright loads the config again in each worker it
// starts, and the workers inherit the variable, so they all reach the server
// the first load started.
export async function testPort(name) {
  if (!process.env[name]) process.env[name] = String(await freePort());
  return Number(process.env[name]);
}

const freePort = () => new Promise((resolve, reject) => {
  const server = net.createServer();
  server.once('error', reject);
  server.listen(0, () => {
    const { port } = server.address();
    server.close(() => resolve(port));
  });
});
