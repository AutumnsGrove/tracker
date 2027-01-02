declare module '*?raw' {
  const text: string;
  export default text;
}

declare namespace Cloudflare {
  interface GlobalProps {
    mainModule: typeof import('../src/index');
  }
  interface Env {
    DB: D1Database;
    ASSETS: Fetcher;
    BACKUPS: R2Bucket;
    SCRATCH: D1Database;
    EMPTY: D1Database;
    VERSION: string;
    LOGBOOK_PASSWORD_HASH?: string;
    LOGBOOK_VAPID_KEY?: string;
    TEST_MIGRATIONS: import('cloudflare:test').D1Migration[];
  }
}
