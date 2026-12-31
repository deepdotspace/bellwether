declare const __DEEPSPACE_APP_ID__: string

/** The app's immutable id, read from wrangler.toml at build time. */
export const APP_ID = __DEEPSPACE_APP_ID__

/** App name — replaced by the CLI during scaffolding */
export const APP_NAME = 'bellwether'

/** Primary scope ID for the app's RecordRoom DO */
export { SCOPE_ID } from './scope'

/** Roles and display config — imported from SDK (single source of truth) */
export { ROLES, ROLE_CONFIG, type Role } from 'deepspace'
